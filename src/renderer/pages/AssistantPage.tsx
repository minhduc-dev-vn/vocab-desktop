import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { AIPromptType, AIResponseEnvelope, VocabularyItem } from "../../shared/types";
import { GEMINI_TTS_VOICES } from "../../shared/geminiVoices";
import { PageHeader } from "../components/PageHeader";
import { shouldFallbackToLocalSpeech, startLocalSpeech, stopLocalSpeech } from "../utils/localSpeech";

interface AssistantPageProps {
  vocabularyItems: VocabularyItem[];
  selectedVocabularyId: number | null;
  onSelectVocabulary: (id: number) => void;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  badge?: "cache" | "fresh";
}

interface AssistantSessionState {
  promptType: AIPromptType;
  userInput: string;
  voiceName: string;
  messages: ChatMessage[];
}

const PROMPT_OPTIONS: Array<{ key: AIPromptType; label: string; needsInput?: boolean; placeholder?: string }> = [
  { key: "explain", label: "Giải thích từ" },
  { key: "examples", label: "Tạo ví dụ mới" },
  { key: "quiz", label: "Tạo câu hỏi luyện tập" },
  {
    key: "correct-sentence",
    label: "Sửa câu của tôi",
    needsInput: true,
    placeholder: "Nhập một câu có sử dụng từ này..."
  },
  { key: "collocation", label: "Gợi ý collocation" },
  { key: "synonym-antonym", label: "Đồng nghĩa / Trái nghĩa" },
  {
    key: "translate-explain",
    label: "Dịch + Giải thích",
    needsInput: true,
    placeholder: "Nhập câu cần dịch..."
  }
];

const VOICE_OPTIONS = GEMINI_TTS_VOICES.map((voice) => ({
  value: voice,
  label: voice
}));

const ASSISTANT_SESSION_KEY = "assistant-session-v1";

export const AssistantPage = ({
  vocabularyItems,
  selectedVocabularyId,
  onSelectVocabulary
}: AssistantPageProps) => {
  const [promptType, setPromptType] = useState<AIPromptType>(() => readAssistantSession().promptType);
  const [userInput, setUserInput] = useState(() => readAssistantSession().userInput);
  const [messages, setMessages] = useState<ChatMessage[]>(() => readAssistantSession().messages);
  const [isLoading, setIsLoading] = useState(false);
  const [voiceName, setVoiceName] = useState(() => readAssistantSession().voiceName);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chatViewportRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const selectedWord = useMemo(
    () => vocabularyItems.find((item) => item.id === selectedVocabularyId) ?? null,
    [vocabularyItems, selectedVocabularyId]
  );

  const selectedPromptOption = PROMPT_OPTIONS.find((item) => item.key === promptType) || PROMPT_OPTIONS[0];

  useEffect(() => {
    if (!chatViewportRef.current) {
      return;
    }
    chatViewportRef.current.scrollTop = chatViewportRef.current.scrollHeight;
  }, [messages, isLoading]);

  useEffect(() => {
    persistAssistantSession({
      promptType,
      userInput,
      voiceName,
      messages
    });
  }, [promptType, userInput, voiceName, messages]);

  useEffect(() => {
    return () => {
      stopActiveAudio(audioRef, audioUrlRef);
      stopLocalSpeech();
      setIsPlayingSpeech(false);
    };
  }, []);

  const handleRun = async () => {
    if (!selectedWord) {
      setError("Vui lòng chọn một từ trước.");
      return;
    }
    if (selectedPromptOption.needsInput && !userInput.trim()) {
      setError("Vui lòng nhập nội dung cho chức năng AI này.");
      return;
    }

    const trimmedInput = userInput.trim();
    const userMessage = buildUserMessage({
      promptType,
      promptLabel: selectedPromptOption.label,
      word: selectedWord.word,
      meaning: selectedWord.meaning,
      userInput: trimmedInput || undefined
    });

    setMessages((current) => [
      ...current,
      {
        id: createMessageId("user"),
        role: "user",
        text: userMessage
      }
    ]);

    setIsLoading(true);
    setError(null);
    try {
      const response = await window.api.ai.runPrompt({
        vocabularyId: selectedWord.id,
        promptType,
        userInput: trimmedInput || undefined
      });

      const assistantText = formatResponseAsChat(response);
      setMessages((current) => [
        ...current,
        {
          id: createMessageId("assistant"),
          role: "assistant",
          text: assistantText,
          badge: response.cached ? "cache" : "fresh"
        }
      ]);

      if (selectedPromptOption.needsInput) {
        setUserInput("");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Yêu cầu AI thất bại.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setError(null);
  };

  const handleSpeakWord = async () => {
    if (!selectedWord) {
      setError("Vui lòng chọn một từ trước.");
      return;
    }

    setError(null);
    setIsGeneratingSpeech(true);
    try {
      const response = await window.api.ai.speakWord({
        word: selectedWord.word,
        voiceName,
        languageCode: "en-US"
      });
      const audioBlob = createPlayableAudioBlob(response.audioBase64, response.mimeType);
      await playAudioBlob(audioBlob, audioRef, audioUrlRef, setIsPlayingSpeech);

      setMessages((current) => [
        ...current,
        {
          id: createMessageId("assistant"),
          role: "assistant",
          text: `Đã phát âm từ "${selectedWord.word}" bằng giọng ${response.voiceName}.`,
          badge: response.cached ? "cache" : "fresh"
        }
      ]);
    } catch (requestError) {
      if (shouldFallbackToLocalSpeech(requestError)) {
        try {
          const local = await startLocalSpeech({
            text: selectedWord.word,
            lang: "en-US",
            preferredVoiceName: voiceName,
            onEnd: () => setIsPlayingSpeech(false),
            onError: () => setIsPlayingSpeech(false)
          });
          setIsPlayingSpeech(true);
          setMessages((current) => [
            ...current,
            {
              id: createMessageId("assistant"),
              role: "assistant",
              text: `Gemini tạm thời giới hạn quota, đã chuyển sang phát âm cục bộ (${local.voiceName}).`,
              badge: "fresh"
            }
          ]);
        } catch (localError) {
          setError(localError instanceof Error ? localError.message : "Không thể phát âm từ vựng.");
        }
      } else {
        setError(requestError instanceof Error ? requestError.message : "Không thể phát âm từ vựng.");
      }
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  const handleStopSpeech = () => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
  };

  return (
    <section className="page fade-in">
      <PageHeader
        title="Trợ lý AI"
        description="Trợ lý trả lời theo kiểu chat để bạn dễ đọc và theo dõi lịch sử hỏi đáp."
      />

      <div className="panel assistant-layout">
        <label>
          Chọn từ
          <select
            value={selectedVocabularyId || ""}
            onChange={(event) => onSelectVocabulary(Number(event.target.value))}
          >
            <option value="" disabled>
              Chọn một từ
            </option>
            {vocabularyItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.word} - {item.meaning}
              </option>
            ))}
          </select>
        </label>

        <label>
          Chức năng AI
          <select value={promptType} onChange={(event) => setPromptType(event.target.value as AIPromptType)}>
            {PROMPT_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {selectedPromptOption.needsInput ? (
          <label>
            Nội dung của bạn
            <textarea
              rows={3}
              placeholder={selectedPromptOption.placeholder}
              value={userInput}
              onChange={(event) => setUserInput(event.target.value)}
            />
          </label>
        ) : null}

        <div className="inline-actions">
          <button className="solid-btn" onClick={() => void handleRun()} disabled={isLoading || !selectedWord}>
            {isLoading ? "Đang xử lý..." : "Gửi cho trợ lý AI"}
          </button>
          <select
            value={voiceName}
            onChange={(event) => setVoiceName(event.target.value)}
            disabled={isGeneratingSpeech || isLoading}
          >
            {VOICE_OPTIONS.map((voice) => (
              <option key={voice.value} value={voice.value}>
                Giọng: {voice.label}
              </option>
            ))}
          </select>
          <button
            className="ghost-btn"
            onClick={() => void (isPlayingSpeech ? handleStopSpeech() : handleSpeakWord())}
            disabled={!selectedWord || isGeneratingSpeech}
          >
            {isGeneratingSpeech
              ? "Đang tạo audio..."
              : isPlayingSpeech
                ? "Dừng phát âm"
                : "Phát âm từ đang chọn"}
          </button>
          <button className="ghost-btn" onClick={handleClearChat} disabled={messages.length === 0 || isLoading}>
            Xóa đoạn chat
          </button>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="chat-window" ref={chatViewportRef}>
          {messages.length === 0 ? (
            <p className="muted">Hãy chọn một từ và gửi câu hỏi. Trợ lý AI sẽ trả lời theo dạng tin nhắn.</p>
          ) : null}

          {messages.map((message) => (
            <article key={message.id} className={`chat-message chat-${message.role}`}>
              <header className="chat-meta">
                <strong>{message.role === "user" ? "Bạn" : "Trợ lý AI"}</strong>
                {message.badge ? (
                  <span className="pill">{message.badge === "cache" ? "Từ cache" : "Phản hồi mới"}</span>
                ) : null}
              </header>
              <p>{message.text}</p>
            </article>
          ))}

          {isLoading ? (
            <article className="chat-message chat-assistant">
              <header className="chat-meta">
                <strong>Trợ lý AI</strong>
              </header>
              <p>Đang suy nghĩ và tạo câu trả lời...</p>
            </article>
          ) : null}
        </div>
      </div>
    </section>
  );
};

const createMessageId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;

const buildUserMessage = (input: {
  promptType: AIPromptType;
  promptLabel: string;
  word: string;
  meaning: string;
  userInput?: string;
}): string => {
  if (input.promptType === "correct-sentence" || input.promptType === "translate-explain") {
    return `${input.promptLabel} cho từ "${input.word}" (${input.meaning}):\n${input.userInput || ""}`;
  }

  return `${input.promptLabel} cho từ "${input.word}" (${input.meaning}).`;
};

const formatResponseAsChat = (response: AIResponseEnvelope): string => {
  const data = response.response as Record<string, unknown>;
  if (typeof data === "string") {
    return data;
  }

  switch (response.promptType) {
    case "explain":
      return [
        line("Nghĩa tiếng Việt", asString(data.vietnameseMeaning)),
        line("Giải nghĩa dễ hiểu", asString(data.simpleEnglishMeaning)),
        line("Loại từ", asString(data.partOfSpeech)),
        listBlock("Ví dụ", asStringArray(data.exampleSentences)),
        listBlock("Collocation thường dùng", asStringArray(data.commonCollocations)),
        listBlock("Từ đồng nghĩa", asStringArray(data.synonyms)),
        listBlock("Từ trái nghĩa", asStringArray(data.antonyms)),
        listBlock("Lỗi thường gặp", asStringArray(data.commonMistakes))
      ]
        .filter(Boolean)
        .join("\n\n");
    case "examples":
      return listFromObjects("5 ví dụ mới", asObjectArray(data.examples), ["sentence", "translation"]);
    case "quiz":
      return listFromObjects("5 câu hỏi luyện tập", asObjectArray(data.questions), [
        "question",
        "answer",
        "explanation"
      ]);
    case "correct-sentence":
      return [
        line("Câu gốc", asString(data.originalSentence)),
        line("Câu đã sửa", asString(data.correctedSentence)),
        line("Giải thích", asString(data.explanation)),
        listBlock("2 cách viết tốt hơn", asStringArray(data.alternatives))
      ]
        .filter(Boolean)
        .join("\n\n");
    case "collocation":
      return listFromObjects("Collocation gợi ý", asObjectArray(data.collocations), [
        "collocation",
        "meaning",
        "example"
      ]);
    case "synonym-antonym":
      return [
        listFromObjects("Từ đồng nghĩa", asObjectArray(data.synonyms), ["word", "note"]),
        listFromObjects("Từ trái nghĩa", asObjectArray(data.antonyms), ["word", "note"])
      ]
        .filter(Boolean)
        .join("\n\n");
    case "translate-explain":
      return [
        line("Câu gốc", asString(data.originalSentence)),
        line("Bản dịch", asString(data.vietnameseTranslation)),
        line("Giải thích", asString(data.explanation)),
        listBlock("Ghi chú ngữ pháp", asStringArray(data.grammarNotes))
      ]
        .filter(Boolean)
        .join("\n\n");
    default:
      return JSON.stringify(response.response, null, 2);
  }
};

const line = (label: string, value: string): string => {
  if (!value) {
    return "";
  }
  return `${label}: ${value}`;
};

const listBlock = (title: string, items: string[]): string => {
  if (items.length === 0) {
    return "";
  }
  return `${title}:\n${items.map((item, index) => `${index + 1}. ${item}`).join("\n")}`;
};

const listFromObjects = (title: string, rows: Array<Record<string, unknown>>, keys: string[]): string => {
  if (rows.length === 0) {
    return "";
  }

  const lines = rows.map((row, index) => {
    const chunks = keys
      .map((key) => asString(row[key]))
      .filter(Boolean)
      .map((value) => `- ${value}`);
    return `${index + 1}.\n${chunks.join("\n")}`;
  });

  return `${title}:\n${lines.join("\n\n")}`;
};

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((entry) => asString(entry)).filter(Boolean) : [];

const asObjectArray = (value: unknown): Array<Record<string, unknown>> =>
  Array.isArray(value)
    ? value.filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    : [];

const createPlayableAudioBlob = (audioBase64: string, mimeType: string): Blob => {
  const pcmBytes = decodeBase64(audioBase64);
  const normalizedMimeType = (mimeType || "").toLowerCase();

  if (normalizedMimeType.includes("wav")) {
    return new Blob([toArrayBuffer(pcmBytes)], { type: "audio/wav" });
  }

  if (
    normalizedMimeType.includes("audio/pcm") ||
    normalizedMimeType.includes("audio/l16") ||
    normalizedMimeType.includes("s16le") ||
    !normalizedMimeType
  ) {
    const wavBytes = wrapPcm16MonoToWav(pcmBytes, 24000);
    return new Blob([toArrayBuffer(wavBytes)], { type: "audio/wav" });
  }

  return new Blob([toArrayBuffer(pcmBytes)], { type: mimeType || "application/octet-stream" });
};

const decodeBase64 = (base64: string): Uint8Array => {
  const clean = base64.trim();
  const binary = window.atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};

const wrapPcm16MonoToWav = (pcmBytes: Uint8Array, sampleRate: number): Uint8Array => {
  const channels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const buffer = new ArrayBuffer(44 + pcmBytes.length);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, pcmBytes.length, true);
  out.set(pcmBytes, 44);

  return out;
};

const writeAscii = (view: DataView, offset: number, text: string): void => {
  for (let index = 0; index < text.length; index += 1) {
    view.setUint8(offset + index, text.charCodeAt(index));
  }
};

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
  const out = new Uint8Array(bytes.byteLength);
  out.set(bytes);
  return out.buffer;
};

const playAudioBlob = async (
  blob: Blob,
  audioRef: MutableRefObject<HTMLAudioElement | null>,
  audioUrlRef: MutableRefObject<string | null>,
  setIsPlayingSpeech: Dispatch<SetStateAction<boolean>>
): Promise<void> => {
  stopActiveAudio(audioRef, audioUrlRef);

  const objectUrl = URL.createObjectURL(blob);
  audioUrlRef.current = objectUrl;
  const audio = new Audio(objectUrl);
  audioRef.current = audio;
  setIsPlayingSpeech(true);

  audio.onended = () => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
  };
  audio.onerror = () => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
  };

  await audio.play();
};

const stopActiveAudio = (
  audioRef: MutableRefObject<HTMLAudioElement | null>,
  audioUrlRef: MutableRefObject<string | null>
): void => {
  const audio = audioRef.current;
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio.onended = null;
    audio.onerror = null;
    audioRef.current = null;
  }

  if (audioUrlRef.current) {
    URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
  }
};

const readAssistantSession = (): AssistantSessionState => {
  const fallback: AssistantSessionState = {
    promptType: "explain",
    userInput: "",
    voiceName: "Kore",
    messages: []
  };

  try {
    const raw = window.sessionStorage.getItem(ASSISTANT_SESSION_KEY);
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<AssistantSessionState>;
    return {
      promptType: isValidPromptType(parsed.promptType) ? parsed.promptType : fallback.promptType,
      userInput: typeof parsed.userInput === "string" ? parsed.userInput : fallback.userInput,
      voiceName: isValidVoiceName(parsed.voiceName) ? parsed.voiceName : fallback.voiceName,
      messages: normalizeMessages(parsed.messages)
    };
  } catch {
    return fallback;
  }
};

const persistAssistantSession = (state: AssistantSessionState): void => {
  try {
    window.sessionStorage.setItem(ASSISTANT_SESSION_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors to keep chat usable even if storage is unavailable.
  }
};

const isValidPromptType = (value: unknown): value is AIPromptType =>
  value === "explain" ||
  value === "examples" ||
  value === "quiz" ||
  value === "correct-sentence" ||
  value === "collocation" ||
  value === "synonym-antonym" ||
  value === "translate-explain";

const isValidVoiceName = (value: unknown): value is string =>
  typeof value === "string" && VOICE_OPTIONS.some((voice) => voice.value === value);

const normalizeMessages = (value: unknown): ChatMessage[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  const normalized: ChatMessage[] = [];

  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const candidate = entry as Partial<ChatMessage>;
    const role = candidate.role === "user" || candidate.role === "assistant" ? candidate.role : null;
    if (!role || typeof candidate.text !== "string" || typeof candidate.id !== "string") {
      continue;
    }

    const message: ChatMessage = {
      id: candidate.id,
      role,
      text: candidate.text
    };

    if (candidate.badge === "cache" || candidate.badge === "fresh") {
      message.badge = candidate.badge;
    }

    normalized.push(message);
  }

  return normalized;
};



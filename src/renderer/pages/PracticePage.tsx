import { useEffect, useMemo, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { QuizMode, QuizQuestion, ReviewRating, VocabularyItem } from "../../shared/types";
import { GEMINI_TTS_VOICES } from "../../shared/geminiVoices";
import { PageHeader } from "../components/PageHeader";
import { shouldFallbackToLocalSpeech, startLocalSpeech, stopLocalSpeech } from "../utils/localSpeech";

interface PracticePageProps {
  dueWords: VocabularyItem[];
  tags: string[];
  onReloadDueWords: () => Promise<void>;
  onRefreshStats: () => Promise<void>;
}

type PracticeSource = "due" | "all" | "tag" | "level" | "random";

const MODE_LABEL: Record<QuizMode, string> = {
  flashcard: "Thẻ ghi nhớ",
  "multiple-choice": "Trắc nghiệm",
  typing: "Gõ lại từ",
  "fill-blank": "Điền vào chỗ trống"
};

const SOURCE_LABEL: Record<PracticeSource, string> = {
  due: "Từ đến hạn (SRS)",
  all: "Ôn lại toàn bộ",
  tag: "Theo tag/chủ đề",
  level: "Theo level",
  random: "Ngẫu nhiên"
};

const VOICE_OPTIONS = GEMINI_TTS_VOICES.map((voice) => ({ value: voice, label: voice }));

export const PracticePage = ({ dueWords, tags, onReloadDueWords, onRefreshStats }: PracticePageProps) => {
  const [mode, setMode] = useState<QuizMode>("flashcard");
  const [source, setSource] = useState<PracticeSource>("due");
  const [selectedTag, setSelectedTag] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<"easy" | "medium" | "hard">("medium");
  const [randomCount, setRandomCount] = useState(20);
  const [queue, setQueue] = useState<VocabularyItem[]>([]);
  const [history, setHistory] = useState<VocabularyItem[]>([]);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPreparingQueue, setIsPreparingQueue] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [userAnswer, setUserAnswer] = useState("");
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hintUsed, setHintUsed] = useState(0);
  const [voiceName, setVoiceName] = useState("Kore");
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const shouldSyncDueQueueRef = useRef(true);

  useEffect(() => {
    if (source !== "due") {
      return;
    }
    if (!shouldSyncDueQueueRef.current) {
      return;
    }
    setQueue(dueWords);
    setHistory([]);
    setSessionTotal(dueWords.length);
  }, [dueWords, source]);

  useEffect(() => {
    return () => {
      stopActiveAudio(audioRef, audioUrlRef);
      stopLocalSpeech();
    };
  }, []);

  const currentWord = queue[0] || null;

  const queueProgress = useMemo(() => {
    if (sessionTotal === 0) {
      return "0/0";
    }
    const completed = Math.max(0, sessionTotal - queue.length);
    return `${completed}/${sessionTotal}`;
  }, [sessionTotal, queue.length]);

  const hintAnswer = useMemo(() => {
    if (!question) {
      return "";
    }
    if (question.mode === "typing" || question.mode === "fill-blank") {
      return question.correctAnswer;
    }
    return "";
  }, [question]);

  const maxHintCount = useMemo(() => {
    const validChars = countHintEligibleChars(hintAnswer);
    if (validChars <= 0) {
      return 0;
    }
    return Math.ceil(validChars / 2);
  }, [hintAnswer]);

  const hintMask = useMemo(() => renderHintMask(hintAnswer, hintUsed), [hintAnswer, hintUsed]);

  useEffect(() => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
    if (!currentWord) {
      setQuestion(null);
      return;
    }
    void loadQuestion(mode, currentWord.id);
  }, [mode, currentWord?.id]);

  const resetInteractionState = () => {
    setShowAnswer(false);
    setUserAnswer("");
    setIsCorrect(null);
    setHintUsed(0);
    setMessage(null);
  };

  const loadQuestion = async (nextMode: QuizMode, vocabularyId: number) => {
    setIsLoading(true);
    setMessage(null);
    resetInteractionState();
    try {
      const nextQuestion = await window.api.practice.createQuestion(nextMode, vocabularyId);
      setQuestion(nextQuestion);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không tạo được câu hỏi.");
    } finally {
      setIsLoading(false);
    }
  };

  const loadAllWordsQueue = async (): Promise<VocabularyItem[]> => {
    shouldSyncDueQueueRef.current = false;
    const words = await window.api.vocabulary.list();
    setQueue(words);
    setHistory([]);
    setSessionTotal(words.length);
    return words;
  };

  const startReviewAllSession = async () => {
    setIsPreparingQueue(true);
    setMessage(null);
    try {
      setSource("all");
      const words = await loadAllWordsQueue();
      if (words.length === 0) {
        setMessage("Chưa có từ vựng để ôn tập.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể tải danh sách ôn lại toàn bộ.");
    } finally {
      setIsPreparingQueue(false);
    }
  };

  const loadPracticeQueue = async () => {
    setIsPreparingQueue(true);
    setMessage(null);
    try {
      if (source === "due") {
        shouldSyncDueQueueRef.current = true;
        await onReloadDueWords();
        return;
      }

      if (source === "all") {
        const words = await loadAllWordsQueue();
        if (words.length === 0) {
          setMessage("Chưa có từ vựng để ôn tập.");
        }
        return;
      }

      if (source === "tag") {
        if (!selectedTag) {
          setMessage("Vui lòng chọn một tag trước khi tạo danh sách luyện tập.");
          return;
        }
        const words = await window.api.vocabulary.list({ tag: selectedTag });
        shouldSyncDueQueueRef.current = false;
        setQueue(words);
        setHistory([]);
        setSessionTotal(words.length);
        if (words.length === 0) {
          setMessage(`Không có từ vựng nào thuộc tag "${selectedTag}".`);
        }
        return;
      }

      if (source === "level") {
        const words = await window.api.vocabulary.list({ level: selectedLevel });
        shouldSyncDueQueueRef.current = false;
        setQueue(words);
        setHistory([]);
        setSessionTotal(words.length);
        if (words.length === 0) {
          setMessage(`Không có từ vựng nào ở level "${selectedLevel}".`);
        }
        return;
      }

      const allWords = await window.api.vocabulary.list();
      const count = Math.max(1, Math.min(Math.trunc(randomCount || 0), allWords.length || 1));
      const sampled = pickRandomWords(allWords, count);
      shouldSyncDueQueueRef.current = false;
      setQueue(sampled);
      setHistory([]);
      setSessionTotal(sampled.length);
      if (sampled.length === 0) {
        setMessage("Chưa có từ vựng để luyện tập ngẫu nhiên.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể tải danh sách luyện tập.");
    } finally {
      setIsPreparingQueue(false);
    }
  };

  const moveToNextWord = () => {
    if (currentWord) {
      setHistory((prev) => [currentWord, ...prev]);
    }
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
    setQueue((prev) => prev.slice(1));
    resetInteractionState();
  };

  const moveCurrentWordToTail = () => {
    if (currentWord) {
      setHistory((prev) => [currentWord, ...prev]);
    }
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
    setQueue((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      const [first, ...rest] = prev;
      return [...rest, first];
    });
    resetInteractionState();
  };

  const moveToPreviousWord = () => {
    const previousWord = history[0];
    if (!previousWord) {
      return;
    }
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
    setHistory((prev) => prev.slice(1));
    setQueue((prev) => [previousWord, ...prev]);
    resetInteractionState();
  };

  const evaluateAnswer = () => {
    if (!question) {
      return;
    }

    if (question.mode === "multiple-choice") {
      setIsCorrect(userAnswer.trim() === question.correctAnswer.trim());
      return;
    }

    if (question.mode === "typing" || question.mode === "fill-blank") {
      setIsCorrect(normalize(userAnswer) === normalize(question.correctAnswer));
      return;
    }

    setShowAnswer(true);
  };

  const submitRating = async (rating: ReviewRating) => {
    if (!question) {
      return;
    }

    setIsLoading(true);
    setMessage(null);
    try {
      await window.api.practice.submitReview({
        vocabularyId: question.vocabularyId,
        mode: question.mode,
        rating
      });

      await onRefreshStats();

      if (rating === "again") {
        moveCurrentWordToTail();
      } else {
        moveToNextWord();
      }

      // Keep current in-session queue stable; refresh due list only for other pages/counters.
      shouldSyncDueQueueRef.current = false;
      await onReloadDueWords();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không gửi được kết quả ôn tập.");
    } finally {
      setIsLoading(false);
    }
  };

  const useHint = () => {
    if (!question || (question.mode !== "typing" && question.mode !== "fill-blank")) {
      return;
    }
    if (hintUsed >= maxHintCount) {
      return;
    }
    setHintUsed((prev) => prev + 1);
  };

  const handleSpeakWord = async () => {
    if (!currentWord) {
      return;
    }
    setIsGeneratingSpeech(true);
    setMessage(null);
    try {
      const response = await window.api.ai.speakWord({
        word: currentWord.word,
        voiceName,
        languageCode: "en-US"
      });
      const audioBlob = createPlayableAudioBlob(response.audioBase64, response.mimeType);
      await playAudioBlob(audioBlob, audioRef, audioUrlRef, setIsPlayingSpeech);
    } catch (error) {
      if (shouldFallbackToLocalSpeech(error)) {
        try {
          await startLocalSpeech({
            text: currentWord.word,
            lang: "en-US",
            preferredVoiceName: voiceName,
            onEnd: () => setIsPlayingSpeech(false),
            onError: () => setIsPlayingSpeech(false)
          });
          setIsPlayingSpeech(true);
          setMessage(null);
        } catch (localError) {
          setMessage(localError instanceof Error ? localError.message : "Không thể phát âm từ vựng này.");
        }
      } else {
        setMessage(error instanceof Error ? error.message : "Không thể phát âm từ vựng này.");
      }
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  const handleStopSpeakWord = () => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
  };

  const canShowRating = showAnswer || isCorrect !== null;

  return (
    <section className="page fade-in">
      <PageHeader
        title="Luyện tập"
        description="Luyện bằng thẻ, trắc nghiệm, gõ lại và điền chỗ trống theo SRS."
        action={
          <div className="inline-actions">
            <span className="pill">Tiến độ {queueProgress}</span>
          </div>
        }
      />

      <div className="panel">
        <div className="toolbar">
          <label>
            Chế độ
            <select value={mode} onChange={(event) => setMode(event.target.value as QuizMode)}>
              {(Object.keys(MODE_LABEL) as QuizMode[]).map((key) => (
                <option key={key} value={key}>
                  {MODE_LABEL[key]}
                </option>
              ))}
            </select>
          </label>

          <label>
            Nguồn luyện tập
            <select value={source} onChange={(event) => setSource(event.target.value as PracticeSource)}>
              {(Object.keys(SOURCE_LABEL) as PracticeSource[]).map((key) => (
                <option key={key} value={key}>
                  {SOURCE_LABEL[key]}
                </option>
              ))}
            </select>
          </label>

          {source === "tag" ? (
            <label>
              Tag
              <select value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)}>
                <option value="">Chọn tag</option>
                {tags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {source === "level" ? (
            <label>
              Level
              <select
                value={selectedLevel}
                onChange={(event) => setSelectedLevel(event.target.value as "easy" | "medium" | "hard")}
              >
                <option value="easy">easy</option>
                <option value="medium">medium</option>
                <option value="hard">hard</option>
              </select>
            </label>
          ) : null}

          {source === "random" ? (
            <label>
              Số từ ngẫu nhiên
              <input
                type="number"
                min={1}
                max={200}
                value={randomCount}
                onChange={(event) => setRandomCount(Number(event.target.value) || 1)}
              />
            </label>
          ) : null}

          <button className="ghost-btn" onClick={() => void loadPracticeQueue()} disabled={isPreparingQueue}>
            {isPreparingQueue
              ? "Đang tải danh sách..."
              : source === "due"
                ? "Tải lại danh sách cần ôn"
                : source === "all"
                  ? "Tải lại toàn bộ từ vựng"
                  : "Tạo danh sách luyện tập"}
          </button>
        </div>

        {!currentWord ? (
          <div className="inline-actions">
            <p className="muted">
              Hiện không có từ cần ôn. Bạn có thể tải lại, thêm từ mới hoặc ôn lại toàn bộ từ vựng.
            </p>
            {source === "due" ? (
              <button className="ghost-btn" onClick={() => void startReviewAllSession()}>
                Ôn lại toàn bộ từ vựng
              </button>
            ) : null}
          </div>
        ) : isLoading ? (
          <p className="muted">Đang tải câu hỏi...</p>
        ) : question ? (
          <div className="practice-card">
            <p className="muted">{MODE_LABEL[question.mode]}</p>
            <h3>{question.prompt}</h3>

            {question.mode === "flashcard" ? (
              <div className="flashcard-layout">
                <button
                  className={`flashcard-scene ${showAnswer ? "flashcard-flipped" : ""}`}
                  onClick={() => setShowAnswer((prev) => !prev)}
                  type="button"
                >
                  <div className="flashcard-3d">
                    <article className="flashcard-face flashcard-front">
                      <p className="flashcard-word">{question.prompt}</p>
                      <p className="flashcard-tip">Bấm vào thẻ để lật</p>
                    </article>

                    <article className="flashcard-face flashcard-back">
                      <p className="flashcard-word">{currentWord.word}</p>
                      {currentWord.phonetic ? <p className="flashcard-meta">{currentWord.phonetic}</p> : null}
                      <p className="flashcard-meta">
                        <strong>Nghĩa:</strong> {question.answer}
                      </p>
                      {question.hint ? (
                        <p className="flashcard-meta">
                          <strong>Ví dụ:</strong> {question.hint}
                        </p>
                      ) : null}
                    </article>
                  </div>
                </button>

                {showAnswer ? (
                  <div className="inline-actions">
                    <select
                      value={voiceName}
                      onChange={(event) => setVoiceName(event.target.value)}
                      disabled={isGeneratingSpeech}
                    >
                      {VOICE_OPTIONS.map((voice) => (
                        <option key={voice.value} value={voice.value}>
                          Giọng: {voice.label}
                        </option>
                      ))}
                    </select>
                    <button
                      className="ghost-btn"
                      onClick={() => void (isPlayingSpeech ? handleStopSpeakWord() : handleSpeakWord())}
                      disabled={isGeneratingSpeech}
                    >
                      {isGeneratingSpeech ? "Đang tạo audio..." : isPlayingSpeech ? "Dừng phát âm" : "Phát âm từ này"}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {question.mode === "multiple-choice" ? (
              <div className="choices-grid">
                {question.choices.map((choice) => (
                  <button
                    key={choice}
                    className={`choice-btn ${userAnswer === choice ? "selected-choice" : ""}`}
                    onClick={() => setUserAnswer(choice)}
                  >
                    {choice}
                  </button>
                ))}
                <button className="solid-btn" onClick={evaluateAnswer} disabled={!userAnswer}>
                  Kiểm tra đáp án
                </button>
              </div>
            ) : null}

            {question.mode === "typing" || question.mode === "fill-blank" ? (
              <div className="typing-block">
                {question.mode === "fill-blank" ? <p className="sentence">{question.sentenceWithBlank}</p> : null}
                <input
                  value={userAnswer}
                  onChange={(event) => setUserAnswer(event.target.value)}
                  placeholder="Nhập đáp án của bạn..."
                />
                <div className="hint-row">
                  <button className="ghost-btn" onClick={useHint} disabled={hintUsed >= maxHintCount || maxHintCount <= 0}>
                    Hint (+1 ký tự)
                  </button>
                  <span className="muted">
                    {hintUsed}/{maxHintCount} gợi ý
                  </span>
                </div>
                {hintUsed > 0 ? (
                  <p className="hint-text">
                    Gợi ý: <strong>{hintMask}</strong>
                  </p>
                ) : null}
                <button className="solid-btn" onClick={evaluateAnswer} disabled={!userAnswer.trim()}>
                  Kiểm tra đáp án
                </button>
              </div>
            ) : null}

            {isCorrect !== null ? (
              <p className={isCorrect ? "success-text" : "error-text"}>
                {isCorrect ? "Đáp án đúng." : "Chưa chính xác. Bạn vẫn có thể đánh giá thẻ này."}
              </p>
            ) : null}

            {isCorrect === false && (question.mode === "typing" || question.mode === "fill-blank") ? (
              <p className="muted">
                Đáp án đúng: <strong>{question.correctAnswer}</strong>
              </p>
            ) : null}

            <div className="practice-actions">
              <button className="ghost-btn" onClick={moveToPreviousWord} disabled={isLoading || history.length === 0}>
                Back
              </button>
              <button className="ghost-btn" onClick={moveToNextWord} disabled={isLoading}>
                Next
              </button>
            </div>

            {canShowRating ? (
              <div className="rating-row">
                <button className="danger-btn" onClick={() => void submitRating("again")} disabled={isLoading}>
                  Học lại
                </button>
                <button className="ghost-btn" onClick={() => void submitRating("hard")} disabled={isLoading}>
                  Khó
                </button>
                <button className="solid-btn" onClick={() => void submitRating("good")} disabled={isLoading}>
                  Tốt
                </button>
                <button className="solid-btn" onClick={() => void submitRating("easy")} disabled={isLoading}>
                  Dễ
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {message ? <p className="error-text">{message}</p> : null}
      </div>
    </section>
  );
};

const normalize = (value: string): string => value.trim().toLowerCase();

const pickRandomWords = (items: VocabularyItem[], count: number): VocabularyItem[] => {
  if (items.length <= count) {
    return [...items];
  }
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, count);
};

const countHintEligibleChars = (value: string): number =>
  [...value].filter((char) => /[A-Za-z]/.test(char)).length;

const renderHintMask = (answer: string, revealCount: number): string => {
  const safeAnswer = answer.trim();
  if (!safeAnswer || revealCount <= 0) {
    return "";
  }

  let revealed = 0;
  const mask = [...safeAnswer].map((char) => {
    if (!/[A-Za-z]/.test(char)) {
      return char;
    }
    if (revealed < revealCount) {
      revealed += 1;
      return char;
    }
    return "_";
  });
  return mask.join(" ");
};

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
    stopLocalSpeech();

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




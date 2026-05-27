import { useEffect, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { AIDictionaryLookupResult, VocabularyItem } from "../../shared/types";
import { GEMINI_TTS_VOICES } from "../../shared/geminiVoices";
import { PageHeader } from "../components/PageHeader";
import { shouldFallbackToLocalSpeech, startLocalSpeech, stopLocalSpeech } from "../utils/localSpeech";

const VOICE_OPTIONS = GEMINI_TTS_VOICES.map((voice) => ({ value: voice, label: voice }));

export const DictionaryPage = () => {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIDictionaryLookupResult | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [localMatches, setLocalMatches] = useState<VocabularyItem[]>([]);
  const [voiceName, setVoiceName] = useState("Kore");
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      stopActiveAudio(audioRef, audioUrlRef);
      stopLocalSpeech();
      setIsPlayingSpeech(false);
    };
  }, []);

  const handleLookup = async () => {
    const cleaned = query.trim();
    if (!cleaned) {
      setError("Vui lòng nhập từ cần tra.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [lookup, matches] = await Promise.all([
        window.api.ai.lookupDictionary({ word: cleaned }),
        window.api.vocabulary.list({ search: cleaned })
      ]);

      setResult(lookup.result);
      setIsCached(lookup.cached);
      setLocalMatches(matches.slice(0, 8));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Không thể tra từ điển lúc này.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeak = async () => {
    if (!result?.word) {
      return;
    }

    setError(null);
    setIsGeneratingSpeech(true);
    try {
      const response = await window.api.ai.speakWord({
        word: result.word,
        voiceName,
        languageCode: "en-US"
      });
      const audioBlob = createPlayableAudioBlob(response.audioBase64, response.mimeType);
      await playAudioBlob(audioBlob, audioRef, audioUrlRef, setIsPlayingSpeech);
    } catch (requestError) {
      if (shouldFallbackToLocalSpeech(requestError)) {
        try {
          await startLocalSpeech({
            text: result.word,
            lang: "en-US",
            preferredVoiceName: voiceName,
            onEnd: () => setIsPlayingSpeech(false),
            onError: () => setIsPlayingSpeech(false)
          });
          setIsPlayingSpeech(true);
          setError(null);
        } catch (localError) {
          setError(localError instanceof Error ? localError.message : "Không thể phát âm từ này.");
        }
      } else {
        setError(requestError instanceof Error ? requestError.message : "Không thể phát âm từ này.");
      }
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  const handleStopSpeak = () => {
    stopActiveAudio(audioRef, audioUrlRef);
    stopLocalSpeech();
    setIsPlayingSpeech(false);
  };

  return (
    <section className="page fade-in">
      <PageHeader
        title="Tra từ điển"
        description="Nhập từ tiếng Anh để xem nghĩa, phiên âm, ví dụ và cụm từ thường dùng."
      />

      <div className="panel dictionary-layout">
        <form
          className="dictionary-search"
          onSubmit={(event) => {
            event.preventDefault();
            void handleLookup();
          }}
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: maintain, consistent, accountant..."
          />
          <button className="solid-btn" type="submit" disabled={isLoading}>
            {isLoading ? "Đang tra..." : "Tra từ"}
          </button>
        </form>

        {error ? <p className="error-text">{error}</p> : null}

        {localMatches.length > 0 ? (
          <div className="result-card">
            <p className="muted">Từ liên quan đã có trong thư viện:</p>
            <div className="inline-actions">
              {localMatches.map((item) => (
                <button
                  key={item.id}
                  className="ghost-btn"
                  type="button"
                  onClick={() => {
                    setQuery(item.word);
                    setError(null);
                  }}
                >
                  {item.word} - {item.meaning}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {result ? (
          <article className="result-card dictionary-result">
            <header className="dictionary-header">
              <div>
                <h3>{result.word}</h3>
                <p className="muted">
                  {result.phonetic || "(chưa có phiên âm)"} • {result.partOfSpeech || "không rõ từ loại"}
                </p>
              </div>
              <span className="pill">{isCached ? "Từ cache" : "Phản hồi mới"}</span>
            </header>

            <p>
              <strong>Nghĩa tiếng Việt:</strong> {result.vietnameseMeaning || "-"}
            </p>
            <p>
              <strong>Giải nghĩa dễ hiểu:</strong> {result.simpleEnglishMeaning || "-"}
            </p>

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
                type="button"
                onClick={() => void (isPlayingSpeech ? handleStopSpeak() : handleSpeak())}
                disabled={isGeneratingSpeech}
              >
                {isGeneratingSpeech ? "Đang tạo audio..." : isPlayingSpeech ? "Dừng phát âm" : "Phát âm"}
              </button>
            </div>

            <section>
              <h4>Ví dụ</h4>
              <ol>
                {result.examples.map((example, index) => (
                  <li key={`${example.english}-${index}`}>
                    <strong>EN:</strong> {example.english}
                    <br />
                    <strong>VI:</strong> {example.vietnamese}
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h4>Collocation thường gặp</h4>
              <p>{result.commonCollocations.join(", ") || "-"}</p>
            </section>

            <section>
              <h4>Synonym</h4>
              <p>{result.synonyms.join(", ") || "-"}</p>
            </section>

            <section>
              <h4>Antonym</h4>
              <p>{result.antonyms.join(", ") || "-"}</p>
            </section>

            <section>
              <h4>Lưu ý dùng từ</h4>
              <ul>
                {result.notes.map((note, index) => (
                  <li key={`${note}-${index}`}>{note}</li>
                ))}
              </ul>
            </section>
          </article>
        ) : (
          <p className="muted">Nhập một từ tiếng Anh và bấm "Tra từ".</p>
        )}
      </div>
    </section>
  );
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



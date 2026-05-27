export interface StartLocalSpeechInput {
  text: string;
  lang?: string;
  preferredVoiceName?: string;
  onEnd?: () => void;
  onError?: () => void;
}

export interface StartLocalSpeechResult {
  voiceName: string;
}

const LOCAL_SPEECH_FALLBACK_WAIT_MS = 400;

export const shouldFallbackToLocalSpeech = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  return (
    lower.includes("resource_exhausted") ||
    (lower.includes("429") && lower.includes("quota")) ||
    lower.includes("rate limit") ||
    lower.includes("quota") ||
    lower.includes("too many requests") ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror")
  );
};

export const startLocalSpeech = async (input: StartLocalSpeechInput): Promise<StartLocalSpeechResult> => {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    throw new Error("Trình duyệt hiện tại không hỗ trợ phát âm cục bộ.");
  }

  const text = (input.text || "").trim();
  if (!text) {
    throw new Error("Không có nội dung để phát âm.");
  }

  const synth = window.speechSynthesis;
  const voices = await getVoicesWithFallback(synth);
  const voice = pickVoice(voices, input.lang || "en-US", input.preferredVoiceName);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = input.lang || "en-US";
  utterance.rate = 0.95;
  utterance.pitch = 1;
  if (voice) {
    utterance.voice = voice;
  }

  return new Promise<StartLocalSpeechResult>((resolve, reject) => {
    let started = false;

    utterance.onstart = () => {
      started = true;
      resolve({ voiceName: voice?.name || "Local Voice" });
    };
    utterance.onend = () => {
      input.onEnd?.();
    };
    utterance.onerror = () => {
      input.onError?.();
      if (!started) {
        reject(new Error("Không thể phát âm bằng giọng cục bộ."));
      }
    };

    synth.cancel();
    synth.speak(utterance);
  });
};

export const stopLocalSpeech = (): void => {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return;
  }
  window.speechSynthesis.cancel();
};

const getVoicesWithFallback = async (synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> => {
  const now = synth.getVoices();
  if (now.length > 0) {
    return now;
  }

  return new Promise<SpeechSynthesisVoice[]>((resolve) => {
    let done = false;
    const finish = () => {
      if (done) {
        return;
      }
      done = true;
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", onVoicesChanged);
      resolve(synth.getVoices());
    };
    const onVoicesChanged = () => finish();
    const timer = window.setTimeout(finish, LOCAL_SPEECH_FALLBACK_WAIT_MS);

    synth.addEventListener("voiceschanged", onVoicesChanged);
  });
};

const pickVoice = (
  voices: SpeechSynthesisVoice[],
  lang: string,
  preferredVoiceName?: string
): SpeechSynthesisVoice | null => {
  if (voices.length === 0) {
    return null;
  }

  const preferred = (preferredVoiceName || "").trim().toLowerCase();
  if (preferred) {
    const exact = voices.find((voice) => voice.name.trim().toLowerCase() === preferred);
    if (exact) {
      return exact;
    }
    const partial = voices.find((voice) => voice.name.trim().toLowerCase().includes(preferred));
    if (partial) {
      return partial;
    }
  }

  const normalizedLang = (lang || "").toLowerCase();
  const langMatch = voices.find((voice) => voice.lang.toLowerCase().startsWith(normalizedLang));
  if (langMatch) {
    return langMatch;
  }

  const englishMatch = voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
  if (englishMatch) {
    return englishMatch;
  }

  return voices[0];
};

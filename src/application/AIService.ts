import type {
  AIDictionaryLookupInput,
  AIDictionaryLookupResponse,
  AIDictionaryLookupResult,
  AIDraftEnrichInput,
  AIDraftEnrichResult,
  AIRequestInput,
  AIResponseEnvelope,
  AISpeakWordInput,
  AISpeakWordResponse,
  AIPromptType,
  PartOfSpeech,
  VocabularyItem
} from "../shared/types";
import { GEMINI_TTS_VOICES } from "../shared/geminiVoices";
import { SQLiteRepository } from "../infrastructure/database/SQLiteRepository";
import { GeminiAdapter } from "../infrastructure/ai/GeminiAdapter";
import { GeminiTtsAdapter } from "../infrastructure/ai/GeminiTtsAdapter";

interface AIServiceOptions {
  apiKey: string;
  model?: string;
}

interface SpeechWarmupOptions {
  voiceNames?: string[];
  languageCode?: string;
}

interface PromptSpec {
  prompt: string;
  schema: Record<string, unknown>;
}

export class AIService {
  private readonly speechCache = new Map<string, AISpeakWordResponse>();
  private readonly dictionaryCache = new Map<string, AIDictionaryLookupResult>();

  constructor(private readonly repository: SQLiteRepository) {}

  async runPrompt(input: AIRequestInput, options: AIServiceOptions): Promise<AIResponseEnvelope> {
    const vocabulary = this.repository.getVocabularyById(input.vocabularyId);
    if (!vocabulary) {
      throw new Error(`Vocabulary item ${input.vocabularyId} not found.`);
    }

    const cached = this.repository.getAICache(input.vocabularyId, input.promptType);
    if (cached) {
      return {
        promptType: input.promptType,
        vocabularyId: input.vocabularyId,
        response: cached,
        cached: true
      };
    }

    const { prompt, schema } = buildPromptSpec(vocabulary, input);
    const adapter = new GeminiAdapter({ apiKey: options.apiKey, model: options.model });
    const response = await adapter.generateJson<unknown>(prompt, schema);

    this.repository.setAICache(input.vocabularyId, input.promptType, response);

    return {
      promptType: input.promptType,
      vocabularyId: input.vocabularyId,
      response,
      cached: false
    };
  }

  async enrichDraft(input: AIDraftEnrichInput, options: AIServiceOptions): Promise<AIDraftEnrichResult> {
    const word = input.word?.trim();
    if (!word) {
      throw new Error("Word is required before running AI support.");
    }

    const { prompt, schema } = buildDraftEnrichSpec({
      ...input,
      word
    });
    const adapter = new GeminiAdapter({ apiKey: options.apiKey, model: options.model });
    const raw = await adapter.generateJson<Record<string, unknown>>(prompt, schema);

    return normalizeDraftEnrichResult(raw, input);
  }

  async speakWord(input: AISpeakWordInput, options: AIServiceOptions): Promise<AISpeakWordResponse> {
    const word = input.word?.trim();
    if (!word) {
      throw new Error("Word is required for pronunciation.");
    }

    const voiceName = input.voiceName?.trim() || "Kore";
    const languageCode = input.languageCode?.trim() || "en-US";
    const cacheKey = [word.toLowerCase(), voiceName.toLowerCase(), languageCode.toLowerCase()].join("|");
    const cached = this.speechCache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
    const persistentCached = this.repository.getGeneralAICache(`tts:${cacheKey}`);
    if (persistentCached) {
      const normalized = normalizeSpeakCacheResult(persistentCached, voiceName);
      if (normalized) {
        this.speechCache.set(cacheKey, { ...normalized, cached: false });
        return { ...normalized, cached: true };
      }
    }

    const adapter = new GeminiTtsAdapter({ apiKey: options.apiKey });
    const generated = await adapter.synthesize({
      text: word,
      voiceName,
      languageCode
    });

    const response: AISpeakWordResponse = {
      audioBase64: generated.audioBase64,
      mimeType: generated.mimeType,
      model: generated.model,
      voiceName: generated.voiceName,
      cached: false
    };
    this.speechCache.set(cacheKey, { ...response, cached: false });
    this.repository.setGeneralAICache(`tts:${cacheKey}`, response);

    return response;
  }

  async lookupDictionary(
    input: AIDictionaryLookupInput,
    options: AIServiceOptions
  ): Promise<AIDictionaryLookupResponse> {
    const word = input.word?.trim();
    if (!word) {
      throw new Error("Word is required for dictionary lookup.");
    }

    const cacheKey = word.toLowerCase();
    const cached = this.dictionaryCache.get(cacheKey);
    if (cached) {
      return {
        result: cached,
        cached: true
      };
    }
    const persistentCached = this.repository.getGeneralAICache(`dict:${cacheKey}`);
    if (persistentCached) {
      const normalized = normalizeDictionaryLookupResult(persistentCached as Record<string, unknown>, word);
      this.dictionaryCache.set(cacheKey, normalized);
      return {
        result: normalized,
        cached: true
      };
    }

    const { prompt, schema } = buildDictionaryLookupSpec(word);
    const adapter = new GeminiAdapter({ apiKey: options.apiKey, model: options.model });
    const raw = await adapter.generateJson<Record<string, unknown>>(prompt, schema);
    const result = normalizeDictionaryLookupResult(raw, word);
    this.dictionaryCache.set(cacheKey, result);
    this.repository.setGeneralAICache(`dict:${cacheKey}`, result);

    return {
      result,
      cached: false
    };
  }

  getSupportedSpeechVoices(): string[] {
    return [...GEMINI_TTS_VOICES];
  }

  async prewarmSpeechForWord(
    wordInput: string,
    options: AIServiceOptions,
    warmupOptions?: SpeechWarmupOptions
  ): Promise<{ word: string; total: number; generated: number; cached: number; failed: number }> {
    const word = wordInput.trim();
    if (!word) {
      return { word: "", total: 0, generated: 0, cached: 0, failed: 0 };
    }

    const voices =
      warmupOptions?.voiceNames && warmupOptions.voiceNames.length > 0
        ? warmupOptions.voiceNames
        : this.getSupportedSpeechVoices();
    const languageCode = warmupOptions?.languageCode?.trim() || "en-US";

    let generated = 0;
    let cached = 0;
    let failed = 0;

    for (const voiceName of voices) {
      try {
        const response = await this.speakWord(
          {
            word,
            voiceName,
            languageCode
          },
          options
        );
        if (response.cached) {
          cached += 1;
        } else {
          generated += 1;
        }
      } catch {
        failed += 1;
      }
    }

    return {
      word,
      total: voices.length,
      generated,
      cached,
      failed
    };
  }
}

const buildPromptSpec = (vocabulary: VocabularyItem, input: AIRequestInput): PromptSpec => {
  const header = [
    "You are an English vocabulary tutor for Vietnamese learners.",
    "Always answer in Vietnamese unless explicitly asked to output English examples.",
    "Keep explanations concise, practical, and easy for beginners.",
    `Word: ${vocabulary.word}`,
    `Vietnamese meaning: ${vocabulary.meaning}`,
    `Part of speech: ${vocabulary.partOfSpeech || "unknown"}`,
    `Phonetic: ${vocabulary.phonetic || "N/A"}`,
    `Example: ${vocabulary.example || "N/A"}`
  ].join("\n");

  if (input.promptType === "explain") {
    return {
      prompt: `${header}
Return JSON with:
- vietnameseMeaning (Vietnamese)
- simpleEnglishMeaning (simple Vietnamese explanation, despite field name)
- partOfSpeech
- 3 exampleSentences (format each item: "EN: ... | VI: ...")
- commonCollocations (Vietnamese-friendly explanations)
- synonyms (English words)
- antonyms (English words)
- commonMistakes (Vietnamese)`,
      schema: explainSchema()
    };
  }

  if (input.promptType === "examples") {
    return {
      prompt: `${header}
Create 5 new example sentences in different contexts (daily life, work, study, travel, technology).
Each example must include:
- sentence: English sentence only
- translation: short Vietnamese translation`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          examples: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                sentence: { type: "string" },
                translation: { type: "string" }
              },
              required: ["sentence", "translation"]
            },
            minItems: 5,
            maxItems: 5
          }
        },
        required: ["examples"]
      }
    };
  }

  if (input.promptType === "quiz") {
    return {
      prompt: `${header}
Generate 5 short practice questions around this word for Vietnamese learners.
Requirements:
- question: can be English or bilingual
- answer: provide answer in Vietnamese when possible
- explanation: one concise Vietnamese explanation`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          questions: {
            type: "array",
            minItems: 5,
            maxItems: 5,
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                question: { type: "string" },
                answer: { type: "string" },
                explanation: { type: "string" }
              },
              required: ["question", "answer", "explanation"]
            }
          }
        },
        required: ["questions"]
      }
    };
  }

  if (input.promptType === "correct-sentence") {
    const sentence = input.userInput?.trim();
    if (!sentence) {
      throw new Error("Please provide a sentence to correct.");
    }
    return {
      prompt: `${header}
User sentence: "${sentence}"
Correct this sentence.
Return:
- correctedSentence in English
- explanation in Vietnamese (very clear and simple)
- 2 improved alternatives in English`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          originalSentence: { type: "string" },
          correctedSentence: { type: "string" },
          explanation: { type: "string" },
          alternatives: {
            type: "array",
            items: { type: "string" },
            minItems: 2,
            maxItems: 2
          }
        },
        required: ["originalSentence", "correctedSentence", "explanation", "alternatives"]
      }
    };
  }

  if (input.promptType === "collocation") {
    return {
      prompt: `${header}
Suggest common collocations and short example phrases.
Requirements:
- collocation: English phrase
- meaning: Vietnamese meaning
- example: English example sentence`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          collocations: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                collocation: { type: "string" },
                meaning: { type: "string" },
                example: { type: "string" }
              },
              required: ["collocation", "meaning", "example"]
            }
          }
        },
        required: ["collocations"]
      }
    };
  }

  if (input.promptType === "synonym-antonym") {
    return {
      prompt: `${header}
Provide useful synonyms and antonyms for intermediate Vietnamese learners.
Include one line of usage note in Vietnamese per word.`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          synonyms: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                word: { type: "string" },
                note: { type: "string" }
              },
              required: ["word", "note"]
            }
          },
          antonyms: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                word: { type: "string" },
                note: { type: "string" }
              },
              required: ["word", "note"]
            }
          }
        },
        required: ["synonyms", "antonyms"]
      }
    };
  }

  if (input.promptType === "translate-explain") {
    const sentence = input.userInput?.trim();
    if (!sentence) {
      throw new Error("Please provide a sentence to translate.");
    }
    return {
      prompt: `${header}
Translate this sentence to Vietnamese: "${sentence}"
Then explain translation choices and grammar points in Vietnamese.`,
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          originalSentence: { type: "string" },
          vietnameseTranslation: { type: "string" },
          explanation: { type: "string" },
          grammarNotes: {
            type: "array",
            items: { type: "string" }
          }
        },
        required: [
          "originalSentence",
          "vietnameseTranslation",
          "explanation",
          "grammarNotes"
        ]
      }
    };
  }

  return assertNever(input.promptType);
};

const buildDraftEnrichSpec = (input: AIDraftEnrichInput): PromptSpec => {
  const context = [
    `Word: ${input.word.trim()}`,
    `Existing meaning: ${input.meaning?.trim() || "N/A"}`,
    `Existing phonetic: ${input.phonetic?.trim() || "N/A"}`,
    `Existing part of speech: ${input.partOfSpeech || "unknown"}`,
    `Existing example: ${input.example?.trim() || "N/A"}`,
    `Learner note: ${input.note?.trim() || "N/A"}`,
    `Existing tags: ${(input.tags || []).join(", ") || "N/A"}`
  ].join("\n");

  return {
    prompt: [
      "You are an English vocabulary tutor for Vietnamese learners.",
      "Help enrich one vocabulary card for a desktop learning app.",
      "Prefer short, practical output.",
      context,
      "",
      "Return JSON with:",
      "- meaning (Vietnamese meaning, concise)",
      "- phonetic (IPA, e.g. /mənˈteɪn/)",
      "- partOfSpeech (one of: noun, verb, adjective, adverb, other)",
      "- example (one simple English sentence using the word)",
      "- note (short usage note in Vietnamese)",
      "- tags (1-4 short lowercase tags such as daily, business, ielts, toeic, it)"
    ].join("\n"),
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        meaning: { type: "string" },
        phonetic: { type: "string" },
        partOfSpeech: {
          type: "string",
          enum: ["noun", "verb", "adjective", "adverb", "other"]
        },
        example: { type: "string" },
        note: { type: "string" },
        tags: {
          type: "array",
          items: { type: "string" },
          minItems: 1,
          maxItems: 4
        }
      },
      required: ["meaning", "phonetic", "partOfSpeech", "example", "note", "tags"]
    }
  };
};

const buildDictionaryLookupSpec = (word: string): PromptSpec => ({
  prompt: [
    "You are an English dictionary assistant for Vietnamese learners.",
    "Always explain in Vietnamese.",
    "Word to lookup:",
    word,
    "",
    "Return JSON with fields:",
    "- word",
    "- phonetic (IPA, if unsure still return best effort)",
    "- partOfSpeech",
    "- vietnameseMeaning (concise)",
    "- simpleEnglishMeaning (explain in simple Vietnamese despite field name)",
    "- examples: array of 3 items, each with english and vietnamese",
    "- commonCollocations: 3-6 items, short and practical",
    "- synonyms: up to 6 common words",
    "- antonyms: up to 6 common words",
    "- notes: 2-4 Vietnamese tips or common mistakes"
  ].join("\n"),
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      word: { type: "string" },
      phonetic: { type: "string" },
      partOfSpeech: { type: "string" },
      vietnameseMeaning: { type: "string" },
      simpleEnglishMeaning: { type: "string" },
      examples: {
        type: "array",
        minItems: 3,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            english: { type: "string" },
            vietnamese: { type: "string" }
          },
          required: ["english", "vietnamese"]
        }
      },
      commonCollocations: {
        type: "array",
        items: { type: "string" }
      },
      synonyms: {
        type: "array",
        items: { type: "string" }
      },
      antonyms: {
        type: "array",
        items: { type: "string" }
      },
      notes: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: [
      "word",
      "phonetic",
      "partOfSpeech",
      "vietnameseMeaning",
      "simpleEnglishMeaning",
      "examples",
      "commonCollocations",
      "synonyms",
      "antonyms",
      "notes"
    ]
  }
});

const explainSchema = (): Record<string, unknown> => ({
  type: "object",
  additionalProperties: false,
  properties: {
    vietnameseMeaning: { type: "string" },
    simpleEnglishMeaning: { type: "string" },
    partOfSpeech: { type: "string" },
    exampleSentences: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3
    },
    commonCollocations: {
      type: "array",
      items: { type: "string" }
    },
    synonyms: {
      type: "array",
      items: { type: "string" }
    },
    antonyms: {
      type: "array",
      items: { type: "string" }
    },
    commonMistakes: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: [
    "vietnameseMeaning",
    "simpleEnglishMeaning",
    "partOfSpeech",
    "exampleSentences",
    "commonCollocations",
    "synonyms",
    "antonyms",
    "commonMistakes"
  ]
});

const normalizeDraftEnrichResult = (
  raw: Record<string, unknown>,
  input: AIDraftEnrichInput
): AIDraftEnrichResult => {
  const meaning = asString(raw.meaning) || input.meaning?.trim() || "";
  if (!meaning) {
    throw new Error("AI did not return a valid meaning. Please try again.");
  }

  return {
    meaning,
    phonetic: asString(raw.phonetic) || input.phonetic?.trim() || "",
    partOfSpeech: normalizePartOfSpeech(raw.partOfSpeech, input.partOfSpeech),
    example: asString(raw.example) || input.example?.trim() || "",
    note: asString(raw.note) || input.note?.trim() || "",
    tags: normalizeTags(raw.tags, input.tags)
  };
};

const normalizePartOfSpeech = (value: unknown, fallback?: PartOfSpeech): PartOfSpeech => {
  const raw = asString(value).toLowerCase();
  if (raw === "noun" || raw === "verb" || raw === "adjective" || raw === "adverb" || raw === "other") {
    return raw;
  }
  return fallback || "other";
};

const normalizeTags = (value: unknown, fallback?: string[]): string[] => {
  if (Array.isArray(value)) {
    const tags = value
      .map((entry) => asString(entry).toLowerCase())
      .filter(Boolean)
      .slice(0, 4);
    if (tags.length > 0) {
      return Array.from(new Set(tags));
    }
  }

  return Array.from(new Set((fallback || []).map((tag) => tag.trim().toLowerCase()).filter(Boolean)));
};

const asString = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

const normalizeDictionaryLookupResult = (
  raw: Record<string, unknown>,
  fallbackWord: string
): AIDictionaryLookupResult => {
  const examplesRaw = Array.isArray(raw.examples) ? raw.examples : [];
  const examples = examplesRaw
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }
      const entry = item as Record<string, unknown>;
      const english = asString(entry.english);
      const vietnamese = asString(entry.vietnamese);
      if (!english || !vietnamese) {
        return null;
      }
      return { english, vietnamese };
    })
    .filter((entry): entry is { english: string; vietnamese: string } => entry !== null);

  return {
    word: asString(raw.word) || fallbackWord,
    phonetic: asString(raw.phonetic),
    partOfSpeech: asString(raw.partOfSpeech),
    vietnameseMeaning: asString(raw.vietnameseMeaning),
    simpleEnglishMeaning: asString(raw.simpleEnglishMeaning),
    examples,
    commonCollocations: normalizeStringList(raw.commonCollocations),
    synonyms: normalizeStringList(raw.synonyms),
    antonyms: normalizeStringList(raw.antonyms),
    notes: normalizeStringList(raw.notes)
  };
};

const normalizeStringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((item) => asString(item))
        .filter(Boolean)
        .slice(0, 12)
    : [];

const normalizeSpeakCacheResult = (value: unknown, fallbackVoiceName: string): AISpeakWordResponse | null => {
  if (!value || typeof value !== "object") {
    return null;
  }
  const raw = value as Record<string, unknown>;
  const audioBase64 = asString(raw.audioBase64);
  const mimeType = asString(raw.mimeType);
  const model = asString(raw.model);
  const voiceName = asString(raw.voiceName) || fallbackVoiceName;
  if (!audioBase64 || !mimeType) {
    return null;
  }
  return {
    audioBase64,
    mimeType,
    model: model || "unknown",
    voiceName,
    cached: false
  };
};

const assertNever = (value: never): never => {
  throw new Error(`Unsupported prompt type: ${String(value)}`);
};

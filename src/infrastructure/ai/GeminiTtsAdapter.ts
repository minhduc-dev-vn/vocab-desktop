import { GoogleGenAI } from "@google/genai";

export interface GeminiTtsAdapterOptions {
  apiKey: string;
  modelCandidates?: string[];
}

export interface GeminiTtsRequestInput {
  text: string;
  voiceName?: string;
  languageCode?: string;
}

export interface GeminiTtsResponse {
  audioBase64: string;
  mimeType: string;
  model: string;
  voiceName: string;
}

const DEFAULT_MODEL_CANDIDATES = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];
const DEFAULT_VOICE_NAME = "Kore";

export class GeminiTtsAdapter {
  private readonly client: GoogleGenAI;
  private readonly modelCandidates: string[];

  constructor(options: GeminiTtsAdapterOptions) {
    if (!options.apiKey) {
      throw new Error("Gemini API key is required.");
    }
    this.client = new GoogleGenAI({ apiKey: options.apiKey });
    this.modelCandidates =
      options.modelCandidates && options.modelCandidates.length > 0
        ? options.modelCandidates
        : DEFAULT_MODEL_CANDIDATES;
  }

  async synthesize(input: GeminiTtsRequestInput): Promise<GeminiTtsResponse> {
    const transcript = input.text.trim();
    if (!transcript) {
      throw new Error("Text is required for speech synthesis.");
    }

    const voiceName = input.voiceName?.trim() || DEFAULT_VOICE_NAME;
    let lastError: unknown = null;

    for (const model of this.modelCandidates) {
      try {
        const response = await this.client.models.generateContent({
          model,
          contents: [{ parts: [{ text: transcript }] }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName }
              },
              ...(input.languageCode?.trim() ? { languageCode: input.languageCode.trim() } : {})
            }
          }
        });

        const { audioBase64, mimeType } = extractAudioData(response);
        return { audioBase64, mimeType, model, voiceName };
      } catch (error) {
        lastError = error;
        if (isModelUnavailableError(error)) {
          continue;
        }
        throw error;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("No Gemini TTS model is currently available for this API key.");
  }
}

const extractAudioData = (response: unknown): { audioBase64: string; mimeType: string } => {
  const root = response as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: {
            data?: string;
            mimeType?: string;
          };
        }>;
      };
    }>;
  };

  const parts = root.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    const data = part.inlineData?.data;
    if (typeof data === "string" && data.trim()) {
      return {
        audioBase64: data,
        mimeType: part.inlineData?.mimeType?.trim() || "audio/pcm;rate=24000"
      };
    }
  }

  throw new Error("Gemini TTS did not return audio data.");
};

const isModelUnavailableError = (error: unknown): boolean => {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return message.includes("not found") || message.includes("not supported for generatecontent");
};

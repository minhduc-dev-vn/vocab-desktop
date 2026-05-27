import { GoogleGenAI } from "@google/genai";

export interface GeminiAdapterOptions {
  apiKey: string;
  model?: string;
}

export class GeminiAdapter {
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(options: GeminiAdapterOptions) {
    if (!options.apiKey) {
      throw new Error("Gemini API key is required.");
    }
    this.client = new GoogleGenAI({ apiKey: options.apiKey });
    this.model = options.model || "gemini-2.5-flash";
  }

  async generateJson<T>(input: string, schema: Record<string, unknown>): Promise<T> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: input,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const textOutput = extractText(response);
    return parseJson<T>(textOutput);
  }
}

const extractText = (response: unknown): string => {
  const anyResponse = response as Record<string, unknown>;
  const text = anyResponse.text;
  if (typeof text === "string" && text.trim()) {
    return text;
  }
  throw new Error("Could not extract text from Gemini response.");
};

const parseJson = <T>(text: string): T => {
  const raw = text.trim().replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
  return JSON.parse(raw) as T;
};

import fs from "node:fs";
import path from "node:path";
import { app, safeStorage } from "electron";
import { getDefaultGeminiApiKey } from "./GeminiKeyConfig";

type ThemeMode = "light" | "dark" | "system";
type FontFamily = "space-grotesk" | "segoe-ui" | "ibm-plex-sans" | "georgia";
type FontWeight = 400 | 500 | 600 | 700;
type ColorPalette = "sky-cream" | "pink-mint" | "aqua-lilac" | "green-peach" | "ice-sun";

interface AppSettings {
  encryptedApiKey?: string;
  apiKeyFallback?: string;
  aiModel: string;
  // Keep backward compatibility with old setting key.
  openAIModel?: string;
  theme: ThemeMode;
  fontFamily: FontFamily;
  fontWeight: FontWeight;
  fontSizePx: number;
  colorPalette: ColorPalette;
  strictAccuracy: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  aiModel: "gemini-2.5-flash",
  theme: "system",
  fontFamily: "space-grotesk",
  fontWeight: 500,
  fontSizePx: 16,
  colorPalette: "sky-cream",
  strictAccuracy: false
};

export class SettingsStore {
  private readonly filePath: string;
  private settings: AppSettings;

  constructor() {
    this.filePath = path.join(app.getPath("userData"), "settings.json");
    this.settings = this.readSettings();
  }

  getTheme(): ThemeMode {
    return this.settings.theme;
  }

  setTheme(theme: ThemeMode): void {
    this.settings.theme = theme;
    this.save();
  }

  getFontFamily(): FontFamily {
    return this.settings.fontFamily;
  }

  setFontFamily(fontFamily: FontFamily): void {
    this.settings.fontFamily = normalizeFontFamily(fontFamily);
    this.save();
  }

  getFontWeight(): FontWeight {
    return this.settings.fontWeight;
  }

  setFontWeight(fontWeight: FontWeight): void {
    this.settings.fontWeight = normalizeFontWeight(fontWeight);
    this.save();
  }

  getFontSizePx(): number {
    return this.settings.fontSizePx;
  }

  setFontSizePx(fontSizePx: number): void {
    this.settings.fontSizePx = normalizeFontSizePx(fontSizePx);
    this.save();
  }

  getColorPalette(): ColorPalette {
    return this.settings.colorPalette;
  }

  setColorPalette(colorPalette: ColorPalette): void {
    this.settings.colorPalette = normalizeColorPalette(colorPalette);
    this.save();
  }

  getStrictAccuracy(): boolean {
    return Boolean(this.settings.strictAccuracy);
  }

  setStrictAccuracy(strictAccuracy: boolean): void {
    this.settings.strictAccuracy = Boolean(strictAccuracy);
    this.save();
  }

  getModel(): string {
    return normalizeGeminiModel(this.settings.aiModel);
  }

  setModel(model: string): void {
    this.settings.aiModel = normalizeGeminiModel(model);
    this.save();
  }

  getApiKey(): string {
    const codeOrEnvKey = getDefaultGeminiApiKey();
    if (codeOrEnvKey) {
      return codeOrEnvKey;
    }

    if (this.settings.encryptedApiKey) {
      try {
        if (safeStorage.isEncryptionAvailable()) {
          return safeStorage.decryptString(Buffer.from(this.settings.encryptedApiKey, "base64"));
        }
      } catch {
        return "";
      }
    }
    if (this.settings.apiKeyFallback) {
      return this.settings.apiKeyFallback;
    }
    return "";
  }

  setApiKey(apiKey: string): void {
    const value = apiKey.trim();
    if (!value) {
      this.settings.encryptedApiKey = undefined;
      this.settings.apiKeyFallback = undefined;
      this.save();
      return;
    }

    if (safeStorage.isEncryptionAvailable()) {
      this.settings.encryptedApiKey = safeStorage.encryptString(value).toString("base64");
      this.settings.apiKeyFallback = undefined;
    } else {
      this.settings.encryptedApiKey = undefined;
      this.settings.apiKeyFallback = value;
    }
    this.save();
  }

  getPublicSettings() {
    return {
      hasApiKey: Boolean(this.getApiKey()),
      model: this.getModel(),
      theme: this.getTheme(),
      fontFamily: this.getFontFamily(),
      fontWeight: this.getFontWeight(),
      fontSizePx: this.getFontSizePx(),
      colorPalette: this.getColorPalette(),
      strictAccuracy: this.getStrictAccuracy()
    };
  }

  private readSettings(): AppSettings {
    if (!fs.existsSync(this.filePath)) {
      return { ...DEFAULT_SETTINGS };
    }

    try {
      const raw = fs.readFileSync(this.filePath, "utf-8");
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      const normalizedModel = normalizeGeminiModel(parsed.aiModel || parsed.openAIModel);

      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        aiModel: normalizedModel,
        fontFamily: normalizeFontFamily(parsed.fontFamily),
        fontWeight: normalizeFontWeight(parsed.fontWeight),
        fontSizePx: normalizeFontSizePx(parsed.fontSizePx),
        colorPalette: normalizeColorPalette(parsed.colorPalette),
        strictAccuracy: Boolean(parsed.strictAccuracy)
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.settings, null, 2), "utf-8");
  }
}

const normalizeGeminiModel = (input?: string): string => {
  const raw = input?.trim();
  if (!raw) {
    return DEFAULT_SETTINGS.aiModel;
  }

  const withoutPrefix = raw.toLowerCase().startsWith("models/") ? raw.slice("models/".length) : raw;
  if (withoutPrefix.toLowerCase().startsWith("gemini-")) {
    return withoutPrefix;
  }

  return DEFAULT_SETTINGS.aiModel;
};

const normalizeFontFamily = (input?: string): FontFamily => {
  const value = input?.trim();
  if (value === "space-grotesk" || value === "segoe-ui" || value === "ibm-plex-sans" || value === "georgia") {
    return value;
  }
  return DEFAULT_SETTINGS.fontFamily;
};

const normalizeFontWeight = (input?: number): FontWeight => {
  if (input === 400 || input === 500 || input === 600 || input === 700) {
    return input;
  }
  return DEFAULT_SETTINGS.fontWeight;
};

const normalizeFontSizePx = (input?: number): number => {
  if (typeof input !== "number" || Number.isNaN(input)) {
    return DEFAULT_SETTINGS.fontSizePx;
  }
  if (input < 13) {
    return 13;
  }
  if (input > 22) {
    return 22;
  }
  return Math.round(input);
};

const normalizeColorPalette = (input?: string): ColorPalette => {
  const value = input?.trim();
  if (
    value === "sky-cream" ||
    value === "pink-mint" ||
    value === "aqua-lilac" ||
    value === "green-peach" ||
    value === "ice-sun"
  ) {
    return value;
  }
  return DEFAULT_SETTINGS.colorPalette;
};

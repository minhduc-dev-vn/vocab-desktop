import type {
  AIDictionaryLookupInput,
  AIDictionaryLookupResponse,
  AIDraftEnrichInput,
  AIDraftEnrichResult,
  AIRequestInput,
  AIResponseEnvelope,
  AISpeakWordInput,
  AISpeakWordResponse,
  DashboardStats,
  Deck,
  ImportResult,
  QuizMode,
  QuizQuestion,
  ReviewCard,
  ReviewUpdateInput,
  VocabularyInput,
  VocabularyItem
} from "./types";

export type FontFamilyOption = "space-grotesk" | "segoe-ui" | "ibm-plex-sans" | "georgia";
export type FontWeightOption = 400 | 500 | 600 | 700;
export type ColorPaletteOption = "sky-cream" | "pink-mint" | "aqua-lilac" | "green-peach" | "ice-sun";
export type ThemeMode = "light" | "dark" | "system";

export interface PublicSettings {
  hasApiKey: boolean;
  model: string;
  theme: ThemeMode;
  fontFamily: FontFamilyOption;
  fontWeight: FontWeightOption;
  fontSizePx: number;
  colorPalette: ColorPaletteOption;
  strictAccuracy: boolean;
}

export interface DesktopApi {
  dashboard: {
    getStats: () => Promise<DashboardStats>;
  };
  vocabulary: {
    list: (filters?: { search?: string; deckId?: number; tag?: string; level?: "easy" | "medium" | "hard" }) => Promise<VocabularyItem[]>;
    get: (id: number) => Promise<VocabularyItem | null>;
    add: (input: VocabularyInput) => Promise<VocabularyItem>;
    update: (id: number, patch: Partial<VocabularyInput>) => Promise<VocabularyItem>;
    remove: (id: number) => Promise<void>;
    listTags: () => Promise<string[]>;
    listDecks: () => Promise<Deck[]>;
    createDeck: (name: string, description?: string) => Promise<Deck>;
    importFromFile: (filePath: string, deckId: number) => Promise<ImportResult>;
    exportBackup: (filePath: string) => Promise<void>;
    importBackup: (filePath: string) => Promise<void>;
    pickImportFile: () => Promise<string | null>;
    pickExportBackupFile: () => Promise<string | null>;
    pickImportBackupFile: () => Promise<string | null>;
  };
  practice: {
    getDueWords: (limit?: number) => Promise<VocabularyItem[]>;
    createQuestion: (mode: QuizMode, vocabularyId: number) => Promise<QuizQuestion>;
    submitReview: (input: ReviewUpdateInput) => Promise<ReviewCard>;
  };
  ai: {
    runPrompt: (input: AIRequestInput) => Promise<AIResponseEnvelope>;
    enrichDraft: (input: AIDraftEnrichInput) => Promise<AIDraftEnrichResult>;
    speakWord: (input: AISpeakWordInput) => Promise<AISpeakWordResponse>;
    lookupDictionary: (input: AIDictionaryLookupInput) => Promise<AIDictionaryLookupResponse>;
  };
  settings: {
    get: () => Promise<PublicSettings>;
    setApiKey: (apiKey: string) => Promise<void>;
    setModel: (model: string) => Promise<void>;
    setTheme: (theme: ThemeMode) => Promise<void>;
    setFontFamily: (fontFamily: FontFamilyOption) => Promise<void>;
    setFontWeight: (fontWeight: FontWeightOption) => Promise<void>;
    setFontSizePx: (fontSizePx: number) => Promise<void>;
    setColorPalette: (colorPalette: ColorPaletteOption) => Promise<void>;
    setStrictAccuracy: (strictAccuracy: boolean) => Promise<void>;
  };
}

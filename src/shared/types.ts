export type PartOfSpeech = "noun" | "verb" | "adjective" | "adverb" | "other";
export type VocabularyLevel = "easy" | "medium" | "hard";

export type QuizMode = "flashcard" | "multiple-choice" | "typing" | "fill-blank";

export type ReviewRating = "again" | "hard" | "good" | "easy";

export type AIPromptType =
  | "explain"
  | "examples"
  | "quiz"
  | "correct-sentence"
  | "collocation"
  | "synonym-antonym"
  | "translate-explain";

export interface Deck {
  id: number;
  name: string;
  description?: string | null;
  createdAt: string;
}

export interface VocabularyItem {
  id: number;
  deckId: number;
  word: string;
  meaning: string;
  level: VocabularyLevel;
  phonetic?: string | null;
  partOfSpeech?: PartOfSpeech | null;
  example?: string | null;
  note?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VocabularyInput {
  deckId: number;
  word: string;
  meaning: string;
  level?: VocabularyLevel;
  phonetic?: string;
  partOfSpeech?: PartOfSpeech;
  example?: string;
  note?: string;
  tags?: string[];
}

export interface ReviewCard {
  id: number;
  vocabularyId: number;
  easeFactor: number;
  intervalDays: number;
  repetitionCount: number;
  nextReviewAt: string;
  lastReviewedAt?: string | null;
}

export interface ReviewLog {
  id: number;
  vocabularyId: number;
  isCorrect: boolean;
  mode: QuizMode;
  reviewedAt: string;
}

export interface DashboardStats {
  totalWords: number;
  dueToday: number;
  streakDays: number;
  accuracy: number;
}

export interface QuizQuestionBase {
  vocabularyId: number;
  mode: QuizMode;
  prompt: string;
}

export interface FlashcardQuestion extends QuizQuestionBase {
  mode: "flashcard";
  answer: string;
  hint?: string | null;
}

export interface MultipleChoiceQuestion extends QuizQuestionBase {
  mode: "multiple-choice";
  choices: string[];
  correctAnswer: string;
}

export interface TypingQuestion extends QuizQuestionBase {
  mode: "typing";
  correctAnswer: string;
}

export interface FillBlankQuestion extends QuizQuestionBase {
  mode: "fill-blank";
  sentenceWithBlank: string;
  correctAnswer: string;
}

export type QuizQuestion =
  | FlashcardQuestion
  | MultipleChoiceQuestion
  | TypingQuestion
  | FillBlankQuestion;

export interface ReviewUpdateInput {
  vocabularyId: number;
  rating: ReviewRating;
  mode: QuizMode;
}

export interface AIExplainPayload {
  vietnameseMeaning: string;
  simpleEnglishMeaning: string;
  partOfSpeech: string;
  exampleSentences: string[];
  commonCollocations: string[];
  synonyms: string[];
  antonyms: string[];
  commonMistakes: string[];
}

export interface AIResponseEnvelope<T = unknown> {
  promptType: AIPromptType;
  vocabularyId: number;
  response: T;
  cached: boolean;
}

export interface AIRequestInput {
  vocabularyId: number;
  promptType: AIPromptType;
  userInput?: string;
}

export interface AISpeakWordInput {
  word: string;
  voiceName?: string;
  languageCode?: string;
}

export interface AISpeakWordResponse {
  audioBase64: string;
  mimeType: string;
  model: string;
  voiceName: string;
  cached: boolean;
}

export interface AIDictionaryLookupInput {
  word: string;
}

export interface AIDictionaryExample {
  english: string;
  vietnamese: string;
}

export interface AIDictionaryLookupResult {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  vietnameseMeaning: string;
  simpleEnglishMeaning: string;
  examples: AIDictionaryExample[];
  commonCollocations: string[];
  synonyms: string[];
  antonyms: string[];
  notes: string[];
}

export interface AIDictionaryLookupResponse {
  result: AIDictionaryLookupResult;
  cached: boolean;
}

export interface AIDraftEnrichInput {
  word: string;
  meaning?: string;
  phonetic?: string;
  partOfSpeech?: PartOfSpeech;
  example?: string;
  note?: string;
  tags?: string[];
}

export interface AIDraftEnrichResult {
  meaning: string;
  phonetic: string;
  partOfSpeech: PartOfSpeech;
  example: string;
  note: string;
  tags: string[];
}

export interface ImportResult {
  imported: number;
  failed: number;
  errors: string[];
}

export interface BackupPayload {
  decks: Deck[];
  vocabularyItems: VocabularyItem[];
  reviewCards: ReviewCard[];
  reviewLogs: ReviewLog[];
  exportedAt: string;
}

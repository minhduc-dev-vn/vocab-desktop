import path from "node:path";
import { app } from "electron";
import { AIService } from "../application/AIService";
import { QuizService } from "../application/QuizService";
import { QuizStrategyFactory } from "../application/QuizStrategyFactory";
import { ReviewService } from "../application/ReviewService";
import { VocabularyService } from "../application/VocabularyService";
import { SQLiteRepository } from "../infrastructure/database/SQLiteRepository";
import { SQLiteDatabase } from "../infrastructure/database/sqlite";
import { FileImportExport } from "../infrastructure/file/FileImportExport";
import { SettingsStore } from "./SettingsStore";
import { SpeechWarmupService } from "./SpeechWarmupService";

export interface AppServices {
  vocabularyService: VocabularyService;
  reviewService: ReviewService;
  quizService: QuizService;
  aiService: AIService;
  settingsStore: SettingsStore;
  speechWarmupService: SpeechWarmupService;
  close: () => void;
}

export const createAppServices = (): AppServices => {
  const dataDir = app.getPath("userData");
  const dbPath = path.join(dataDir, "vocab-app.db");

  const sqlite = new SQLiteDatabase(dbPath);
  sqlite.migrate();

  const repository = new SQLiteRepository(sqlite.connection);
  const fileIO = new FileImportExport();
  const settingsStore = new SettingsStore();

  const vocabularyService = new VocabularyService(repository, fileIO);
  vocabularyService.ensureDefaultDeck();

  const reviewService = new ReviewService(repository, {
    strictAccuracyProvider: () => settingsStore.getStrictAccuracy()
  });
  const quizService = new QuizService(repository, new QuizStrategyFactory());
  const aiService = new AIService(repository);
  const speechWarmupService = new SpeechWarmupService(aiService, vocabularyService, settingsStore);
  speechWarmupService.warmupAllVocabularyInBackground();

  return {
    vocabularyService,
    reviewService,
    quizService,
    aiService,
    settingsStore,
    speechWarmupService,
    close: () => sqlite.close()
  };
};

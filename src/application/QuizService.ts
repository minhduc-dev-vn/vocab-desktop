import type { QuizMode, QuizQuestion } from "../shared/types";
import { SQLiteRepository } from "../infrastructure/database/SQLiteRepository";
import { QuizStrategyFactory } from "./QuizStrategyFactory";

export class QuizService {
  constructor(
    private readonly repository: SQLiteRepository,
    private readonly strategyFactory: QuizStrategyFactory
  ) {}

  createQuestion(mode: QuizMode, vocabularyId: number): QuizQuestion {
    const vocabulary = this.repository.getVocabularyById(vocabularyId);
    if (!vocabulary) {
      throw new Error(`Vocabulary item ${vocabularyId} not found.`);
    }

    const strategy = this.strategyFactory.getStrategy(mode);
    const distractorMeanings =
      mode === "multiple-choice" ? this.repository.getRandomMeaningsExcluding(vocabularyId, 6) : [];

    return strategy.buildQuestion({
      vocabulary,
      distractorMeanings
    });
  }
}

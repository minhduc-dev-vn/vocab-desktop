import type { QuizMode, QuizQuestion, VocabularyItem } from "../../shared/types";

export interface QuizGenerationContext {
  vocabulary: VocabularyItem;
  distractorMeanings: string[];
}

export interface QuizStrategy {
  readonly mode: QuizMode;
  buildQuestion(context: QuizGenerationContext): QuizQuestion;
}

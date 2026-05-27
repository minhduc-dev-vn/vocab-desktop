import type { QuizMode } from "../shared/types";

export interface QuizEntity {
  mode: QuizMode;
  prompt: string;
  vocabularyId: number;
}

import type { TypingQuestion } from "../../shared/types";
import type { QuizGenerationContext, QuizStrategy } from "./QuizStrategy";

export class TypingStrategy implements QuizStrategy {
  readonly mode = "typing" as const;

  buildQuestion(context: QuizGenerationContext): TypingQuestion {
    const { vocabulary } = context;
    return {
      mode: this.mode,
      vocabularyId: vocabulary.id,
      prompt: `Gõ lại từ tiếng Anh cho nghĩa: ${vocabulary.meaning}`,
      correctAnswer: vocabulary.word
    };
  }
}

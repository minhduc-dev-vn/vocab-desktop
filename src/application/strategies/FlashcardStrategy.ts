import type { FlashcardQuestion } from "../../shared/types";
import type { QuizGenerationContext, QuizStrategy } from "./QuizStrategy";

export class FlashcardStrategy implements QuizStrategy {
  readonly mode = "flashcard" as const;

  buildQuestion(context: QuizGenerationContext): FlashcardQuestion {
    const { vocabulary } = context;
    return {
      mode: this.mode,
      vocabularyId: vocabulary.id,
      prompt: vocabulary.word,
      answer: vocabulary.meaning,
      hint: vocabulary.example || null
    };
  }
}

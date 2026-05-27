import type { QuizMode } from "../shared/types";
import { FlashcardStrategy } from "./strategies/FlashcardStrategy";
import { FillBlankStrategy } from "./strategies/FillBlankStrategy";
import { MultipleChoiceStrategy } from "./strategies/MultipleChoiceStrategy";
import type { QuizStrategy } from "./strategies/QuizStrategy";
import { TypingStrategy } from "./strategies/TypingStrategy";

export class QuizStrategyFactory {
  private readonly map = new Map<QuizMode, QuizStrategy>([
    ["flashcard", new FlashcardStrategy()],
    ["multiple-choice", new MultipleChoiceStrategy()],
    ["typing", new TypingStrategy()],
    ["fill-blank", new FillBlankStrategy()]
  ]);

  getStrategy(mode: QuizMode): QuizStrategy {
    const strategy = this.map.get(mode);
    if (!strategy) {
      throw new Error(`Unsupported quiz mode: ${mode}`);
    }
    return strategy;
  }
}

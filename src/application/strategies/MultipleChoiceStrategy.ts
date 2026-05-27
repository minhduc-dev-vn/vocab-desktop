import type { MultipleChoiceQuestion } from "../../shared/types";
import type { QuizGenerationContext, QuizStrategy } from "./QuizStrategy";
import { shuffle } from "./quizUtils";

export class MultipleChoiceStrategy implements QuizStrategy {
  readonly mode = "multiple-choice" as const;

  buildQuestion(context: QuizGenerationContext): MultipleChoiceQuestion {
    const { vocabulary, distractorMeanings } = context;
    const choices = shuffle([vocabulary.meaning, ...distractorMeanings]).slice(0, 4);

    if (!choices.includes(vocabulary.meaning)) {
      choices[Math.floor(Math.random() * choices.length)] = vocabulary.meaning;
    }

    return {
      mode: this.mode,
      vocabularyId: vocabulary.id,
      prompt: `Chọn nghĩa đúng của từ "${vocabulary.word}"`,
      choices,
      correctAnswer: vocabulary.meaning
    };
  }
}

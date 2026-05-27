import type { FillBlankQuestion, VocabularyItem } from "../../shared/types";
import type { QuizGenerationContext, QuizStrategy } from "./QuizStrategy";

export class FillBlankStrategy implements QuizStrategy {
  readonly mode = "fill-blank" as const;

  buildQuestion(context: QuizGenerationContext): FillBlankQuestion {
    const { vocabulary } = context;
    const template = createBlankSentence(vocabulary.example || "", vocabulary.word);
    const partOfSpeech = vocabulary.partOfSpeech || "word";

    return {
      mode: this.mode,
      vocabularyId: vocabulary.id,
      prompt: `Fill in the blank with the correct ${partOfSpeech}.`,
      sentenceWithBlank: template || createEnglishFallback(vocabulary),
      correctAnswer: vocabulary.word
    };
  }
}

const createBlankSentence = (example: string, word: string): string => {
  const normalizedExample = example.trim();
  const normalizedWord = word.trim();

  if (!normalizedExample || !normalizedWord) {
    return "";
  }

  if (!isLikelyEnglishSentence(normalizedExample)) {
    return "";
  }

  const escapedWord = normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${escapedWord}\\b`, "i");

  if (!pattern.test(normalizedExample)) {
    return "";
  }

  return normalizedExample.replace(pattern, "______");
};

const isLikelyEnglishSentence = (value: string): boolean => {
  // Reject Vietnamese diacritics to avoid mixed-language fallback in this mode.
  const hasVietnameseAccents = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    value
  );

  if (hasVietnameseAccents) {
    return false;
  }

  return /[a-z]/i.test(value);
};

const createEnglishFallback = (vocabulary: VocabularyItem): string => {
  const meaningHint = vocabulary.meaning ? ` (Meaning: ${vocabulary.meaning})` : "";
  const partOfSpeech = vocabulary.partOfSpeech || "other";

  if (partOfSpeech === "verb") {
    return `I need to ______ this skill every day.${meaningHint}`;
  }

  if (partOfSpeech === "adjective") {
    return `This lesson is very ______ for beginners.${meaningHint}`;
  }

  if (partOfSpeech === "adverb") {
    return `She explained the idea ______ during the meeting.${meaningHint}`;
  }

  if (partOfSpeech === "noun") {
    return `This ______ is important in my daily work.${meaningHint}`;
  }

  return `Please use ______ correctly in this sentence.${meaningHint}`;
};

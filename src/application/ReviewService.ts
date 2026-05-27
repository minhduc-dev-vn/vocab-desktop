import type { ReviewCard, ReviewRating, ReviewUpdateInput } from "../shared/types";
import { SQLiteRepository } from "../infrastructure/database/SQLiteRepository";

const DAY_MS = 86_400_000;
const AGAIN_REVIEW_DELAY_MINUTES = 10;

interface ReviewServiceOptions {
  strictAccuracyProvider?: () => boolean;
}

export class ReviewService {
  constructor(
    private readonly repository: SQLiteRepository,
    private readonly options: ReviewServiceOptions = {}
  ) {}

  getDueVocabulary(limit = 20) {
    return this.repository.getDueVocabulary(limit);
  }

  getReviewCard(vocabularyId: number): ReviewCard {
    return this.repository.getReviewCardByVocabularyId(vocabularyId) || this.repository.createReviewCard(vocabularyId);
  }

  submitReview(input: ReviewUpdateInput): ReviewCard {
    const current = this.getReviewCard(input.vocabularyId);
    const updated = this.nextCardState(current, input.rating);
    this.repository.addReviewLog(input.vocabularyId, this.isCorrectByRating(input.rating), input.mode);
    return this.repository.updateReviewCard(updated);
  }

  getDashboardStats() {
    return this.repository.getDashboardStats();
  }

  private nextCardState(card: ReviewCard, rating: ReviewRating): ReviewCard {
    let intervalDays = card.intervalDays;
    let easeFactor = card.easeFactor;
    let repetitionCount = card.repetitionCount;

    if (rating === "again") {
      intervalDays = 1;
      easeFactor -= 0.2;
      repetitionCount = 0;
    } else if (rating === "hard") {
      intervalDays = Math.max(1, Math.round(card.intervalDays * 1.2));
      easeFactor -= 0.05;
      repetitionCount += 1;
    } else if (rating === "good") {
      intervalDays = Math.max(1, Math.round(card.intervalDays * 2));
      easeFactor += 0.1;
      repetitionCount += 1;
    } else {
      intervalDays = Math.max(1, Math.round(card.intervalDays * 3));
      easeFactor += 0.15;
      repetitionCount += 1;
    }

    easeFactor = Math.min(3.2, Math.max(1.3, Number(easeFactor.toFixed(2))));
    const now = new Date();
    const nextReviewAt =
      rating === "again"
        ? new Date(now.getTime() + AGAIN_REVIEW_DELAY_MINUTES * 60_000).toISOString()
        : new Date(now.getTime() + intervalDays * DAY_MS).toISOString();

    return {
      ...card,
      easeFactor,
      intervalDays,
      repetitionCount,
      nextReviewAt,
      lastReviewedAt: now.toISOString()
    };
  }

  private isCorrectByRating(rating: ReviewRating): boolean {
    if (rating === "again") {
      return false;
    }
    if (rating === "hard") {
      return !this.options.strictAccuracyProvider?.();
    }
    return true;
  }
}

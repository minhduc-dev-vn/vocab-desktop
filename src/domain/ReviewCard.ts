export interface ReviewCardEntity {
  id: number;
  vocabularyId: number;
  easeFactor: number;
  intervalDays: number;
  repetitionCount: number;
  nextReviewAt: string;
  lastReviewedAt?: string | null;
}

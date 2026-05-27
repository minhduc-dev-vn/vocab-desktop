import { AIService } from "../application/AIService";
import { VocabularyService } from "../application/VocabularyService";
import { SettingsStore } from "./SettingsStore";

const DEFAULT_LANGUAGE_CODE = "en-US";
const DELAY_BETWEEN_WORDS_MS = 120;

export class SpeechWarmupService {
  private readonly queue: string[] = [];
  private readonly queued = new Set<string>();
  private isRunning = false;

  constructor(
    private readonly aiService: AIService,
    private readonly vocabularyService: VocabularyService,
    private readonly settingsStore: SettingsStore
  ) {}

  warmupAllVocabularyInBackground(): void {
    const allWords = this.vocabularyService.listVocabulary().map((item) => item.word);
    this.enqueueWords(allWords);
  }

  enqueueWord(wordInput: string): void {
    const word = normalizeWord(wordInput);
    if (!word || this.queued.has(word)) {
      return;
    }

    this.queued.add(word);
    this.queue.push(word);
    this.kickoff();
  }

  enqueueWords(words: string[]): void {
    for (const word of words) {
      this.enqueueWord(word);
    }
  }

  private kickoff(): void {
    if (this.isRunning) {
      return;
    }

    const apiKey = this.settingsStore.getApiKey();
    if (!apiKey) {
      return;
    }

    this.isRunning = true;
    void this.consumeQueue();
  }

  private async consumeQueue(): Promise<void> {
    while (this.queue.length > 0) {
      const word = this.queue.shift();
      if (!word) {
        continue;
      }
      this.queued.delete(word);

      const apiKey = this.settingsStore.getApiKey();
      if (!apiKey) {
        continue;
      }

      await this.aiService.prewarmSpeechForWord(
        word,
        { apiKey },
        {
          voiceNames: this.aiService.getSupportedSpeechVoices(),
          languageCode: DEFAULT_LANGUAGE_CODE
        }
      );

      await sleep(DELAY_BETWEEN_WORDS_MS);
    }

    this.isRunning = false;

    if (this.queue.length > 0) {
      this.kickoff();
    }
  }
}

const normalizeWord = (value: string): string => value.trim();

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

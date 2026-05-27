import { create } from "zustand";
import type { DesktopApi } from "../../shared/api";
import type { DashboardStats, Deck, VocabularyItem } from "../../shared/types";

interface VocabularyFilters {
  search?: string;
  deckId?: number;
  tag?: string;
  level?: "easy" | "medium" | "hard";
}

interface AppStore {
  stats: DashboardStats | null;
  vocabularyItems: VocabularyItem[];
  decks: Deck[];
  tags: string[];
  selectedVocabularyId: number | null;
  filters: VocabularyFilters;
  isLoading: boolean;
  errorMessage: string | null;
  bootstrap: () => Promise<void>;
  refreshStats: () => Promise<void>;
  refreshMeta: () => Promise<void>;
  refreshVocabulary: () => Promise<void>;
  setFilters: (filters: VocabularyFilters) => void;
  setSelectedVocabularyId: (id: number | null) => void;
  clearError: () => void;
}

const defaultFilters: VocabularyFilters = {};
const BRIDGE_WAIT_TIMEOUT_MS = 8000;
const BRIDGE_WAIT_INTERVAL_MS = 60;
const BRIDGE_BOOTSTRAP_RETRY_MS = 500;
const BRIDGE_MAX_RETRY = 4;
let bridgeRetryCount = 0;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const getBridgeApi = (): Partial<DesktopApi> | undefined =>
  (window as unknown as { api?: Partial<DesktopApi> }).api;

const isBridgeReady = (): boolean => {
  const api = getBridgeApi();
  return (
    typeof api?.dashboard?.getStats === "function" &&
    typeof api?.vocabulary?.list === "function" &&
    typeof api?.practice?.getDueWords === "function"
  );
};

const waitForBridge = async (
  timeoutMs = BRIDGE_WAIT_TIMEOUT_MS,
  intervalMs = BRIDGE_WAIT_INTERVAL_MS
): Promise<boolean> => {
  const start = Date.now();
  while (Date.now() - start <= timeoutMs) {
    if (isBridgeReady()) {
      return true;
    }
    await sleep(intervalMs);
  }
  return false;
};

export const useAppStore = create<AppStore>((set, get) => ({
  stats: null,
  vocabularyItems: [],
  decks: [],
  tags: [],
  selectedVocabularyId: null,
  filters: defaultFilters,
  isLoading: false,
  errorMessage: null,
  bootstrap: async () => {
    set({ isLoading: true, errorMessage: null });
    try {
      const ready = await waitForBridge();
      if (!ready) {
        bridgeRetryCount += 1;
        if (bridgeRetryCount <= BRIDGE_MAX_RETRY) {
          set({ isLoading: true, errorMessage: null });
          setTimeout(() => {
            void get().bootstrap();
          }, BRIDGE_BOOTSTRAP_RETRY_MS);
          return;
        }

        set({
          isLoading: false,
          errorMessage:
            "Desktop bridge chưa khởi tạo. Hãy tắt toàn bộ Node process rồi chạy lại npm run dev."
        });
        return;
      }
      bridgeRetryCount = 0;

      const [stats, decks, tags, vocabularyItems] = await Promise.all([
        window.api.dashboard.getStats(),
        window.api.vocabulary.listDecks(),
        window.api.vocabulary.listTags(),
        window.api.vocabulary.list()
      ]);

      set({
        stats,
        decks,
        tags,
        vocabularyItems,
        selectedVocabularyId: vocabularyItems[0]?.id ?? null,
        isLoading: false
      });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage: error instanceof Error ? error.message : "Không thể khởi tạo dữ liệu ứng dụng."
      });
    }
  },
  refreshStats: async () => {
    if (!isBridgeReady()) {
      return;
    }
    const stats = await window.api.dashboard.getStats();
    set({ stats });
  },
  refreshMeta: async () => {
    if (!isBridgeReady()) {
      return;
    }
    const [decks, tags] = await Promise.all([window.api.vocabulary.listDecks(), window.api.vocabulary.listTags()]);
    set({ decks, tags });
  },
  refreshVocabulary: async () => {
    if (!isBridgeReady()) {
      return;
    }
    const filters = get().filters;
    const items = await window.api.vocabulary.list(filters);
    set((state) => ({
      vocabularyItems: items,
      selectedVocabularyId:
        state.selectedVocabularyId && items.some((item) => item.id === state.selectedVocabularyId)
          ? state.selectedVocabularyId
          : items[0]?.id ?? null
    }));
  },
  setFilters: (filters) => set({ filters }),
  setSelectedVocabularyId: (id) => set({ selectedVocabularyId: id }),
  clearError: () => set({ errorMessage: null })
}));

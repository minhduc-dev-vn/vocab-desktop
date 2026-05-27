import { useEffect, useMemo, useState } from "react";
import type { VocabularyInput, VocabularyItem } from "../shared/types";
import { useAppStore } from "./hooks/useAppStore";
import { AddVocabularyPage } from "./pages/AddVocabularyPage";
import { AssistantPage } from "./pages/AssistantPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DictionaryPage } from "./pages/DictionaryPage";
import { PracticePage } from "./pages/PracticePage";
import { SettingsPage } from "./pages/SettingsPage";
import { VocabularyPage } from "./pages/VocabularyPage";
import { applyAppearanceSettings } from "./theme/appearance";

type PageKey = "dashboard" | "vocabulary" | "add" | "dictionary" | "practice" | "assistant" | "settings";

const NAV_ITEMS: Array<{ key: PageKey; label: string }> = [
  { key: "dashboard", label: "Tổng quan" },
  { key: "vocabulary", label: "Thư viện từ vựng" },
  { key: "add", label: "Thêm từ vựng" },
  { key: "dictionary", label: "Tra từ điển" },
  { key: "practice", label: "Luyện tập" },
  { key: "assistant", label: "Trợ lý AI" },
  { key: "settings", label: "Cài đặt" }
];

export const App = () => {
  const [activePage, setActivePage] = useState<PageKey>("dashboard");
  const [dueWords, setDueWords] = useState<VocabularyItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const {
    stats,
    decks,
    tags,
    vocabularyItems,
    selectedVocabularyId,
    isLoading,
    errorMessage,
    bootstrap,
    refreshStats,
    refreshMeta,
    refreshVocabulary,
    setFilters,
    setSelectedVocabularyId,
    clearError
  } = useAppStore();

  useEffect(() => {
    void (async () => {
      try {
        await bootstrap();
        await Promise.all([loadDueWords(), loadAndApplyAppearance()]);
      } catch (error) {
        setToast(error instanceof Error ? error.message : "Không thể khởi tạo ứng dụng.");
      }
    })();
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemThemeChanged = () => {
      void loadAndApplyAppearance();
    };

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", onSystemThemeChanged);
      return () => media.removeEventListener("change", onSystemThemeChanged);
    }

    media.addListener(onSystemThemeChanged);
    return () => media.removeListener(onSystemThemeChanged);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDueWords = async () => {
    if (!window.api?.practice?.getDueWords) {
      return;
    }
    const words = await window.api.practice.getDueWords(60);
    setDueWords(words);
  };

  const refreshAll = async () => {
    await Promise.all([refreshStats(), refreshMeta(), refreshVocabulary(), loadDueWords()]);
  };

  const loadAndApplyAppearance = async () => {
    const settings = await window.api.settings.get();
    applyAppearanceSettings(settings);
  };

  const onApplyFilters = async (filters: {
    search?: string;
    deckId?: number;
    tag?: string;
    level?: "easy" | "medium" | "hard";
  }) => {
    setFilters(filters);
    await refreshVocabulary();
  };

  const onClearFilters = async () => {
    setFilters({});
    await refreshVocabulary();
  };

  const onAddVocabulary = async (input: VocabularyInput) => {
    const created = await window.api.vocabulary.add(input);
    await Promise.all([refreshVocabulary(), refreshMeta(), refreshStats(), loadDueWords()]);
    setSelectedVocabularyId(created.id);
    setToast(`Đã thêm "${created.word}".`);
    return created;
  };

  const onUpdateVocabulary = async (id: number, patch: Partial<VocabularyInput>) => {
    await window.api.vocabulary.update(id, patch);
    await Promise.all([refreshVocabulary(), refreshMeta()]);
    setToast("Đã cập nhật từ.");
  };

  const onDeleteVocabulary = async (id: number) => {
    await window.api.vocabulary.remove(id);
    await Promise.all([refreshVocabulary(), refreshStats(), refreshMeta(), loadDueWords()]);
    setToast("Đã xóa từ.");
  };

  const onImportVocabulary = async (deckId: number) => {
    const filePath = await window.api.vocabulary.pickImportFile();
    if (!filePath) {
      return;
    }
    const result = await window.api.vocabulary.importFromFile(filePath, deckId);
    await refreshAll();
    setToast(`Nhập xong: ${result.imported} thành công, ${result.failed} thất bại.`);
  };

  const onExportBackup = async () => {
    const filePath = await window.api.vocabulary.pickExportBackupFile();
    if (!filePath) {
      return;
    }
    await window.api.vocabulary.exportBackup(filePath);
    setToast(`Đã xuất backup: ${filePath}`);
  };

  const onImportBackup = async () => {
    const filePath = await window.api.vocabulary.pickImportBackupFile();
    if (!filePath) {
      return;
    }
    await window.api.vocabulary.importBackup(filePath);
    await refreshAll();
    setToast("Đã khôi phục backup.");
  };

  const page = useMemo(() => {
    if (activePage === "dashboard") {
      return <DashboardPage stats={stats} dueWords={dueWords} onRefresh={refreshAll} />;
    }

    if (activePage === "vocabulary") {
      return (
        <VocabularyPage
          vocabularyItems={vocabularyItems}
          decks={decks}
          tags={tags}
          selectedVocabularyId={selectedVocabularyId}
          onSelectVocabulary={setSelectedVocabularyId}
          onApplyFilters={onApplyFilters}
          onClearFilters={onClearFilters}
          onUpdateVocabulary={onUpdateVocabulary}
          onDeleteVocabulary={onDeleteVocabulary}
          onImportVocabulary={onImportVocabulary}
          onExportBackup={onExportBackup}
          onImportBackup={onImportBackup}
        />
      );
    }

    if (activePage === "add") {
      return <AddVocabularyPage decks={decks} onAddVocabulary={onAddVocabulary} />;
    }

    if (activePage === "dictionary") {
      return <DictionaryPage />;
    }

    if (activePage === "practice") {
      return (
        <PracticePage
          dueWords={dueWords}
          tags={tags}
          onReloadDueWords={loadDueWords}
          onRefreshStats={refreshStats}
        />
      );
    }

    if (activePage === "assistant") {
      return (
        <AssistantPage
          vocabularyItems={vocabularyItems}
          selectedVocabularyId={selectedVocabularyId}
          onSelectVocabulary={setSelectedVocabularyId}
        />
      );
    }

    return <SettingsPage onDataChanged={refreshAll} onAppearanceUpdated={loadAndApplyAppearance} />;
  }, [activePage, stats, dueWords, vocabularyItems, decks, tags, selectedVocabularyId]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>LexiForge</h1>
          <p>Xây dựng vốn từ tiếng Anh mỗi ngày.</p>
        </div>

        <nav className="nav-stack">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              className={`nav-btn ${activePage === item.key ? "active-nav" : ""}`}
              onClick={() => setActivePage(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <p>{stats ? `${stats.totalWords} từ` : "0 từ"} • {stats ? `${stats.dueToday} cần ôn` : "0 cần ôn"}</p>
        </div>
      </aside>

      <main className="main-content">
        {isLoading ? <p className="muted">Đang tải dữ liệu...</p> : page}
        {errorMessage ? (
          <div className="toast error-toast">
            <span>{errorMessage}</span>
            <button onClick={clearError}>x</button>
          </div>
        ) : null}
        {toast ? <div className="toast">{toast}</div> : null}
      </main>
    </div>
  );
};

import { useEffect, useMemo, useState } from "react";
import type { Deck, VocabularyInput, VocabularyItem } from "../../shared/types";
import { PageHeader } from "../components/PageHeader";

interface VocabularyPageProps {
  vocabularyItems: VocabularyItem[];
  decks: Deck[];
  tags: string[];
  selectedVocabularyId: number | null;
  onSelectVocabulary: (id: number) => void;
  onApplyFilters: (filters: {
    search?: string;
    deckId?: number;
    tag?: string;
    level?: "easy" | "medium" | "hard";
  }) => Promise<void>;
  onClearFilters: () => Promise<void>;
  onUpdateVocabulary: (id: number, patch: Partial<VocabularyInput>) => Promise<void>;
  onDeleteVocabulary: (id: number) => Promise<void>;
  onImportVocabulary: (deckId: number) => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: () => Promise<void>;
}

const defaultForm: Partial<VocabularyInput> = {
  word: "",
  meaning: "",
  level: "medium",
  phonetic: "",
  partOfSpeech: "other",
  example: "",
  note: "",
  tags: []
};

export const VocabularyPage = ({
  vocabularyItems,
  decks,
  tags,
  selectedVocabularyId,
  onSelectVocabulary,
  onApplyFilters,
  onClearFilters,
  onUpdateVocabulary,
  onDeleteVocabulary,
  onImportVocabulary,
  onExportBackup,
  onImportBackup
}: VocabularyPageProps) => {
  const [search, setSearch] = useState("");
  const [selectedDeck, setSelectedDeck] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [selectedLevel, setSelectedLevel] = useState<string>("");
  const [editForm, setEditForm] = useState(defaultForm);
  const [isSaving, setIsSaving] = useState(false);

  const selectedItem = useMemo(
    () => vocabularyItems.find((item) => item.id === selectedVocabularyId) ?? null,
    [selectedVocabularyId, vocabularyItems]
  );

  useEffect(() => {
    if (!selectedItem) {
      setEditForm(defaultForm);
      return;
    }

    setEditForm({
      word: selectedItem.word,
      meaning: selectedItem.meaning,
      level: selectedItem.level,
      phonetic: selectedItem.phonetic || "",
      partOfSpeech: selectedItem.partOfSpeech || "other",
      example: selectedItem.example || "",
      note: selectedItem.note || "",
      tags: selectedItem.tags
    });
  }, [selectedItem]);

  const handleSave = async () => {
    if (!selectedItem) {
      return;
    }
    setIsSaving(true);
    try {
      await onUpdateVocabulary(selectedItem.id, {
        ...editForm,
        tags: splitTags((editForm.tags || []).join(","))
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="page fade-in">
      <PageHeader
        title="Thư viện từ vựng"
        description="Tìm kiếm, lọc, chỉnh sửa và quản lý kho từ vựng cá nhân."
        action={
          <div className="inline-actions">
            <button className="ghost-btn" onClick={() => void onExportBackup()}>
              Xuất backup
            </button>
            <button className="ghost-btn" onClick={() => void onImportBackup()}>
              Khôi phục backup
            </button>
          </div>
        }
      />

      <div className="panel">
        <div className="toolbar">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Tìm từ hoặc nghĩa..."
          />
          <select value={selectedDeck} onChange={(event) => setSelectedDeck(event.target.value)}>
            <option value="">Tất cả bộ từ</option>
            {decks.map((deck) => (
              <option key={deck.id} value={deck.id}>
                {deck.name}
              </option>
            ))}
          </select>
          <select value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)}>
            <option value="">Tất cả tag</option>
            {tags.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
          <select value={selectedLevel} onChange={(event) => setSelectedLevel(event.target.value)}>
            <option value="">Tất cả level</option>
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="hard">hard</option>
          </select>
          <button
            className="solid-btn"
            onClick={() =>
              void onApplyFilters({
                search: search || undefined,
                deckId: selectedDeck ? Number(selectedDeck) : undefined,
                tag: selectedTag || undefined,
                level: selectedLevel ? (selectedLevel as "easy" | "medium" | "hard") : undefined
              })
            }
          >
            Áp dụng
          </button>
          <button
            className="ghost-btn"
            onClick={() => {
              setSearch("");
              setSelectedDeck("");
              setSelectedTag("");
              setSelectedLevel("");
              void onClearFilters();
            }}
          >
            Đặt lại
          </button>
          <button
            className="solid-btn"
            onClick={() => void onImportVocabulary(selectedDeck ? Number(selectedDeck) : decks[0]?.id || 1)}
          >
            Nhập CSV/Excel
          </button>
        </div>

        <div className="split-grid">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Từ</th>
                  <th>Nghĩa</th>
                  <th>Level</th>
                  <th>POS</th>
                  <th>Tag</th>
                </tr>
              </thead>
              <tbody>
                {vocabularyItems.map((item) => (
                  <tr
                    key={item.id}
                    className={item.id === selectedVocabularyId ? "active-row" : ""}
                    onClick={() => onSelectVocabulary(item.id)}
                  >
                    <td>{item.word}</td>
                    <td>{item.meaning}</td>
                    <td>{item.level}</td>
                    <td>{item.partOfSpeech || "-"}</td>
                    <td>{item.tags.join(", ") || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="editor-panel">
            <h3>Chi tiết từ</h3>
            {!selectedItem ? (
              <p className="muted">Chọn một từ để chỉnh sửa.</p>
            ) : (
              <>
                <label>
                  Từ
                  <input
                    value={editForm.word || ""}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, word: event.target.value }))}
                  />
                </label>
                <label>
                  Nghĩa
                  <input
                    value={editForm.meaning || ""}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, meaning: event.target.value }))}
                  />
                </label>
                <label>
                  Level
                  <select
                    value={editForm.level || "medium"}
                    onChange={(event) =>
                      setEditForm((prev) => ({
                        ...prev,
                        level: event.target.value as VocabularyInput["level"]
                      }))
                    }
                  >
                    <option value="easy">easy</option>
                    <option value="medium">medium</option>
                    <option value="hard">hard</option>
                  </select>
                </label>
                <label>
                  Phiên âm
                  <input
                    value={editForm.phonetic || ""}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, phonetic: event.target.value }))}
                  />
                </label>
                <label>
                  Từ loại
                  <select
                    value={editForm.partOfSpeech || "other"}
                    onChange={(event) =>
                      setEditForm((prev) => ({
                        ...prev,
                        partOfSpeech: event.target.value as VocabularyInput["partOfSpeech"]
                      }))
                    }
                  >
                    <option value="noun">noun</option>
                    <option value="verb">verb</option>
                    <option value="adjective">adjective</option>
                    <option value="adverb">adverb</option>
                    <option value="other">khac</option>
                  </select>
                </label>
                <label>
                  Ví dụ
                  <textarea
                    rows={3}
                    value={editForm.example || ""}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, example: event.target.value }))}
                  />
                </label>
                <label>
                  Ghi chú
                  <textarea
                    rows={3}
                    value={editForm.note || ""}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, note: event.target.value }))}
                  />
                </label>
                <label>
                  Tag (cách nhau bằng dấu phẩy)
                  <input
                    value={(editForm.tags || []).join(", ")}
                    onChange={(event) =>
                      setEditForm((prev) => ({ ...prev, tags: splitTags(event.target.value) }))
                    }
                  />
                </label>

                <div className="inline-actions">
                  <button className="solid-btn" disabled={isSaving} onClick={() => void handleSave()}>
                    {isSaving ? "Đang lưu..." : "Lưu"}
                  </button>
                  <button className="danger-btn" onClick={() => void onDeleteVocabulary(selectedItem.id)}>
                    Xóa
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

const splitTags = (input: string): string[] =>
  input
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

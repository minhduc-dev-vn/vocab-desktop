import { useState } from "react";
import type { AIDraftEnrichResult, Deck, VocabularyInput, VocabularyItem } from "../../shared/types";
import { PageHeader } from "../components/PageHeader";

interface AddVocabularyPageProps {
  decks: Deck[];
  onAddVocabulary: (input: VocabularyInput) => Promise<VocabularyItem>;
}

const defaultForm: VocabularyInput = {
  deckId: 1,
  word: "",
  meaning: "",
  level: "medium",
  phonetic: "",
  partOfSpeech: "other",
  example: "",
  note: "",
  tags: []
};

export const AddVocabularyPage = ({ decks, onAddVocabulary }: AddVocabularyPageProps) => {
  const [form, setForm] = useState<VocabularyInput>({ ...defaultForm });
  const [isSaving, setIsSaving] = useState(false);
  const [lastCreated, setLastCreated] = useState<VocabularyItem | null>(null);
  const [aiResult, setAiResult] = useState<AIDraftEnrichResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      const created = await onAddVocabulary({
        ...form,
        deckId: Number(form.deckId) || decks[0]?.id || 1
      });
      setLastCreated(created);
      setMessage(`Đã lưu "${created.word}" thành công.`);
      setForm({
        ...defaultForm,
        deckId: created.deckId
      });
      setAiResult(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lưu từ thất bại.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAskAI = async () => {
    if (!form.word.trim()) {
      setMessage("Vui lòng nhập từ trước khi dùng hỗ trợ AI.");
      return;
    }

    setAiLoading(true);
    setMessage(null);
    try {
      const suggestion = await window.api.ai.enrichDraft({
        word: form.word.trim(),
        meaning: form.meaning.trim() || undefined,
        phonetic: form.phonetic?.trim() || undefined,
        partOfSpeech: form.partOfSpeech,
        example: form.example?.trim() || undefined,
        note: form.note?.trim() || undefined,
        tags: form.tags?.filter(Boolean) || []
      });

      setAiResult(suggestion);
      setForm((prev) => applySuggestionToForm(prev, suggestion));
      setMessage("AI đã bổ sung thông tin tiếng Anh vào form. Bạn có thể chỉnh lại trước khi lưu.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gửi yêu cầu AI thất bại.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section className="page fade-in">
      <PageHeader
        title="Thêm từ vựng"
        description="Nhập từ mới với nghĩa, phiên âm, từ loại, ví dụ, ghi chú và tag."
      />

      <div className="panel form-panel">
        <label>
          Bộ từ
          <select
            value={form.deckId}
            onChange={(event) => setForm((prev) => ({ ...prev, deckId: Number(event.target.value) }))}
          >
            {(decks.length > 0 ? decks : [{ id: 1, name: "Default", createdAt: "" }]).map((deck) => (
              <option value={deck.id} key={deck.id}>
                {deck.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Từ
          <input value={form.word} onChange={(event) => setForm((prev) => ({ ...prev, word: event.target.value }))} />
        </label>
        <label>
          Nghĩa tiếng Việt
          <input
            value={form.meaning}
            onChange={(event) => setForm((prev) => ({ ...prev, meaning: event.target.value }))}
          />
        </label>
        <label>
          Level
          <select
            value={form.level || "medium"}
            onChange={(event) =>
              setForm((prev) => ({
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
            value={form.phonetic}
            onChange={(event) => setForm((prev) => ({ ...prev, phonetic: event.target.value }))}
          />
        </label>
        <label>
          Từ loại
          <select
            value={form.partOfSpeech}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                partOfSpeech: event.target.value as VocabularyInput["partOfSpeech"]
              }))
            }
          >
            <option value="noun">noun</option>
            <option value="verb">verb</option>
            <option value="adjective">adjective</option>
            <option value="adverb">adverb</option>
            <option value="other">khác</option>
          </select>
        </label>
        <label>
          Ví dụ
          <textarea
            rows={3}
            value={form.example}
            onChange={(event) => setForm((prev) => ({ ...prev, example: event.target.value }))}
          />
        </label>
        <label>
          Ghi chú cá nhân
          <textarea
            rows={3}
            value={form.note}
            onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
          />
        </label>
        <label>
          Tag (cách nhau bằng dấu phẩy)
          <input
            value={(form.tags ?? []).join(", ")}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                tags: event.target.value
                  .split(",")
                  .map((tag) => tag.trim())
                  .filter(Boolean)
              }))
            }
          />
        </label>

        <div className="inline-actions">
          <button className="solid-btn" onClick={() => void handleSave()} disabled={isSaving}>
            {isSaving ? "Đang lưu..." : "Lưu từ"}
          </button>
          <button className="ghost-btn" onClick={() => void handleAskAI()} disabled={aiLoading || !form.word.trim()}>
            {aiLoading ? "Đang xử lý AI..." : "Hỗ trợ tiếng Anh bằng AI"}
          </button>
        </div>

        {message ? <p className="info-text">{message}</p> : null}
        {lastCreated ? <p className="success-text">Từ vừa lưu: {lastCreated.word}</p> : null}
      </div>

      {aiResult ? (
        <div className="panel">
          <h3>Gợi ý AI</h3>
          <p className="muted">Nội dung đã được tự động điền vào form (ưu tiên giữ dữ liệu bạn đã nhập).</p>
          <ul>
            <li>Nghĩa: {aiResult.meaning || "(không có)"}</li>
            <li>Phiên âm: {aiResult.phonetic || "(không có)"}</li>
            <li>Từ loại: {aiResult.partOfSpeech}</li>
            <li>Ví dụ: {aiResult.example || "(không có)"}</li>
            <li>Ghi chú: {aiResult.note || "(không có)"}</li>
            <li>Tag: {(aiResult.tags || []).join(", ") || "(không có)"}</li>
          </ul>
        </div>
      ) : null}
    </section>
  );
};

const applySuggestionToForm = (form: VocabularyInput, suggestion: AIDraftEnrichResult): VocabularyInput => {
  const mergedTags = mergeTags(form.tags || [], suggestion.tags || []);

  return {
    ...form,
    meaning: form.meaning.trim() || suggestion.meaning,
    phonetic: form.phonetic?.trim() || suggestion.phonetic,
    partOfSpeech:
      form.partOfSpeech && form.partOfSpeech !== "other" ? form.partOfSpeech : suggestion.partOfSpeech,
    example: form.example?.trim() || suggestion.example,
    note: form.note?.trim() || suggestion.note,
    tags: mergedTags
  };
};

const mergeTags = (current: string[], incoming: string[]): string[] => {
  const normalized = [...current, ...incoming]
    .map((tag) => tag.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);
  return Array.from(new Set(normalized));
};

import { useEffect, useState } from "react";
import type { ColorPaletteOption, FontFamilyOption, FontWeightOption, ThemeMode } from "../../shared/api";
import { PageHeader } from "../components/PageHeader";
import { COLOR_PALETTE_OPTIONS } from "../theme/appearance";

interface SettingsPageProps {
  onDataChanged: () => Promise<void>;
  onAppearanceUpdated: () => Promise<void>;
}

const FONT_FAMILY_OPTIONS: Array<{ value: FontFamilyOption; label: string }> = [
  { value: "space-grotesk", label: "Space Grotesk (hiện đại)" },
  { value: "segoe-ui", label: "Segoe UI (Windows)" },
  { value: "ibm-plex-sans", label: "IBM Plex Sans (gọn gàng)" },
  { value: "georgia", label: "Georgia (serif)" }
];

const FONT_WEIGHT_OPTIONS: Array<{ value: FontWeightOption; label: string }> = [
  { value: 400, label: "400 - Regular" },
  { value: 500, label: "500 - Medium" },
  { value: 600, label: "600 - SemiBold" },
  { value: 700, label: "700 - Bold" }
];

export const SettingsPage = ({ onDataChanged, onAppearanceUpdated }: SettingsPageProps) => {
  const [apiKey, setApiKey] = useState("");
  const [theme, setTheme] = useState<ThemeMode>("system");
  const [fontFamily, setFontFamily] = useState<FontFamilyOption>("space-grotesk");
  const [fontWeight, setFontWeight] = useState<FontWeightOption>(500);
  const [fontSizePx, setFontSizePx] = useState(16);
  const [colorPalette, setColorPalette] = useState<ColorPaletteOption>("sky-cream");
  const [strictAccuracy, setStrictAccuracy] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void loadSettings();
  }, []);

  const loadSettings = async () => {
    const settings = await window.api.settings.get();
    setTheme(settings.theme);
    setFontFamily(settings.fontFamily);
    setFontWeight(settings.fontWeight);
    setFontSizePx(settings.fontSizePx);
    setColorPalette(settings.colorPalette);
    setStrictAccuracy(settings.strictAccuracy);
    setHasApiKey(settings.hasApiKey);
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    setMessage(null);
    try {
      await Promise.all([
        window.api.settings.setTheme(theme),
        window.api.settings.setFontFamily(fontFamily),
        window.api.settings.setFontWeight(fontWeight),
        window.api.settings.setFontSizePx(fontSizePx),
        window.api.settings.setColorPalette(colorPalette),
        window.api.settings.setStrictAccuracy(strictAccuracy)
      ]);
      if (apiKey.trim()) {
        await window.api.settings.setApiKey(apiKey.trim());
        setApiKey("");
      }
      await loadSettings();
      await onAppearanceUpdated();
      setMessage("Đã lưu cài đặt.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Lưu cài đặt thất bại.");
    } finally {
      setIsSaving(false);
    }
  };

  const exportBackup = async () => {
    const filePath = await window.api.vocabulary.pickExportBackupFile();
    if (!filePath) {
      return;
    }
    await window.api.vocabulary.exportBackup(filePath);
    setMessage(`Đã xuất backup đến ${filePath}`);
  };

  const importBackup = async () => {
    const filePath = await window.api.vocabulary.pickImportBackupFile();
    if (!filePath) {
      return;
    }
    await window.api.vocabulary.importBackup(filePath);
    await onDataChanged();
    setMessage("Đã khôi phục backup thành công.");
  };

  return (
    <section className="page fade-in">
      <PageHeader title="Cài đặt" description="Cấu hình API key, giao diện, thống kê và backup/restore." />

      <div className="panel settings-grid">
        <label>
          Gemini API key
          <input
            type="password"
            placeholder={hasApiKey ? "API key đã lưu. Nhập để thay thế." : "AIza..."}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
          />
        </label>

        <label>
          Giao diện
          <select value={theme} onChange={(event) => setTheme(event.target.value as ThemeMode)}>
            <option value="system">Theo hệ thống</option>
            <option value="light">Sáng</option>
            <option value="dark">Tối</option>
          </select>
        </label>

        <label>
          Font chữ
          <select value={fontFamily} onChange={(event) => setFontFamily(event.target.value as FontFamilyOption)}>
            {FONT_FAMILY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Độ đậm chữ (font-weight)
          <select
            value={fontWeight}
            onChange={(event) => setFontWeight(Number(event.target.value) as FontWeightOption)}
          >
            {FONT_WEIGHT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Cỡ chữ toàn app: {fontSizePx}px
          <input
            type="range"
            min={13}
            max={22}
            step={1}
            value={fontSizePx}
            onChange={(event) => setFontSizePx(Number(event.target.value))}
          />
        </label>

        <label className="settings-switch">
          <input
            type="checkbox"
            checked={strictAccuracy}
            onChange={(event) => setStrictAccuracy(event.target.checked)}
          />
          <span>
            Strict accuracy: khi bật, nút <strong>Khó</strong> sẽ không tính là đúng trong thống kê Accuracy.
          </span>
        </label>

        <div className="settings-palette-block">
          <p className="settings-label">Bảng màu giao diện</p>
          <div className="palette-grid">
            {COLOR_PALETTE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`palette-option ${colorPalette === option.value ? "active-palette" : ""}`}
                onClick={() => setColorPalette(option.value)}
              >
                <span className="palette-swatches">
                  {option.swatches.map((hex) => (
                    <span key={hex} className="swatch-dot" style={{ backgroundColor: hex }} />
                  ))}
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="inline-actions">
          <button className="solid-btn" onClick={() => void handleSaveSettings()} disabled={isSaving}>
            {isSaving ? "Đang lưu..." : "Lưu cài đặt"}
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>Backup / Khôi phục</h3>
        <div className="inline-actions">
          <button className="ghost-btn" onClick={() => void exportBackup()}>
            Xuất backup
          </button>
          <button className="ghost-btn" onClick={() => void importBackup()}>
            Khôi phục backup
          </button>
        </div>
      </div>

      {message ? <p className="info-text">{message}</p> : null}
    </section>
  );
};

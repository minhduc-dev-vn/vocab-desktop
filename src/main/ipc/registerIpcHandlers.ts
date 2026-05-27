import { dialog, ipcMain } from "electron";
import { IPC_CHANNELS } from "../../shared/ipc";
import type { AppServices } from "../createAppServices";

let isRegistered = false;

export const registerIpcHandlers = (services: AppServices): void => {
  if (isRegistered) {
    return;
  }
  isRegistered = true;

  ipcMain.handle(IPC_CHANNELS.DASHBOARD_GET_STATS, async () => services.reviewService.getDashboardStats());

  ipcMain.handle(IPC_CHANNELS.VOCABULARY_LIST, async (_event, filters) =>
    services.vocabularyService.listVocabulary(filters)
  );
  ipcMain.handle(IPC_CHANNELS.VOCABULARY_GET, async (_event, id: number) =>
    services.vocabularyService.getVocabularyById(id)
  );
  ipcMain.handle(IPC_CHANNELS.VOCABULARY_ADD, async (_event, input) => {
    const created = services.vocabularyService.addVocabulary(input);
    services.speechWarmupService.enqueueWord(created.word);
    return created;
  });
  ipcMain.handle(IPC_CHANNELS.VOCABULARY_UPDATE, async (_event, id: number, patch) => {
    const updated = services.vocabularyService.updateVocabulary(id, patch);
    services.speechWarmupService.enqueueWord(updated.word);
    return updated;
  });
  ipcMain.handle(IPC_CHANNELS.VOCABULARY_DELETE, async (_event, id: number) => {
    services.vocabularyService.deleteVocabulary(id);
  });
  ipcMain.handle(IPC_CHANNELS.VOCABULARY_TAGS, async () => services.vocabularyService.listTags());
  ipcMain.handle(IPC_CHANNELS.DECK_LIST, async () => services.vocabularyService.listDecks());
  ipcMain.handle(IPC_CHANNELS.DECK_CREATE, async (_event, name: string, description?: string) =>
    services.vocabularyService.createDeck(name, description)
  );

  ipcMain.handle(IPC_CHANNELS.IMPORT_VOCAB, async (_event, filePath: string, deckId: number) => {
    const result = services.vocabularyService.importVocabulary(filePath, deckId);
    services.speechWarmupService.warmupAllVocabularyInBackground();
    return result;
  });
  ipcMain.handle(IPC_CHANNELS.EXPORT_BACKUP, async (_event, filePath: string) =>
    services.vocabularyService.exportBackup(filePath)
  );
  ipcMain.handle(IPC_CHANNELS.IMPORT_BACKUP, async (_event, filePath: string) => {
    services.vocabularyService.importBackup(filePath);
    services.speechWarmupService.warmupAllVocabularyInBackground();
  });

  ipcMain.handle(IPC_CHANNELS.PICK_IMPORT_FILE, async () => {
    const result = await dialog.showOpenDialog({
      title: "Chon file tu vung",
      filters: [{ name: "File tu vung", extensions: ["csv", "xlsx", "xls"] }],
      properties: ["openFile"]
    });
    return result.canceled ? null : result.filePaths[0] || null;
  });

  ipcMain.handle(IPC_CHANNELS.PICK_EXPORT_BACKUP_FILE, async () => {
    const result = await dialog.showSaveDialog({
      title: "Xuat file backup",
      defaultPath: "vocab-backup.json",
      filters: [{ name: "JSON", extensions: ["json"] }]
    });
    return result.canceled ? null : result.filePath || null;
  });

  ipcMain.handle(IPC_CHANNELS.PICK_IMPORT_BACKUP_FILE, async () => {
    const result = await dialog.showOpenDialog({
      title: "Chon file backup de khoi phuc",
      filters: [{ name: "JSON", extensions: ["json"] }],
      properties: ["openFile"]
    });
    return result.canceled ? null : result.filePaths[0] || null;
  });

  ipcMain.handle(IPC_CHANNELS.REVIEW_DUE, async (_event, limit?: number) =>
    services.reviewService.getDueVocabulary(limit)
  );
  ipcMain.handle(IPC_CHANNELS.QUIZ_CREATE, async (_event, mode, vocabularyId: number) =>
    services.quizService.createQuestion(mode, vocabularyId)
  );
  ipcMain.handle(IPC_CHANNELS.REVIEW_SUBMIT, async (_event, input) =>
    services.reviewService.submitReview(input)
  );

  ipcMain.handle(IPC_CHANNELS.AI_RUN_PROMPT, async (_event, input) => {
    const apiKey = services.settingsStore.getApiKey();
    if (!apiKey) {
      throw new Error("Chua cau hinh Gemini API key.");
    }

    try {
      return await services.aiService.runPrompt(input, {
        apiKey,
        model: services.settingsStore.getModel()
      });
    } catch (error) {
      throw new Error(mapGeminiError(error));
    }
  });

  ipcMain.handle(IPC_CHANNELS.AI_ENRICH_DRAFT, async (_event, input) => {
    const apiKey = services.settingsStore.getApiKey();
    if (!apiKey) {
      throw new Error("Chua cau hinh Gemini API key.");
    }

    try {
      return await services.aiService.enrichDraft(input, {
        apiKey,
        model: services.settingsStore.getModel()
      });
    } catch (error) {
      throw new Error(mapGeminiError(error));
    }
  });

  ipcMain.handle(IPC_CHANNELS.AI_SPEAK_WORD, async (_event, input) => {
    const apiKey = services.settingsStore.getApiKey();
    if (!apiKey) {
      throw new Error("Chua cau hinh Gemini API key.");
    }

    try {
      return await services.aiService.speakWord(input, {
        apiKey
      });
    } catch (error) {
      throw new Error(mapGeminiError(error));
    }
  });

  ipcMain.handle(IPC_CHANNELS.AI_LOOKUP_DICTIONARY, async (_event, input) => {
    const apiKey = services.settingsStore.getApiKey();
    if (!apiKey) {
      throw new Error("Chua cau hinh Gemini API key.");
    }

    try {
      return await services.aiService.lookupDictionary(input, {
        apiKey,
        model: services.settingsStore.getModel()
      });
    } catch (error) {
      throw new Error(mapGeminiError(error));
    }
  });

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, async () => services.settingsStore.getPublicSettings());
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_API_KEY, async (_event, apiKey: string) => {
    services.settingsStore.setApiKey(apiKey);
    if (apiKey.trim()) {
      services.speechWarmupService.warmupAllVocabularyInBackground();
    }
  });
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_MODEL, async (_event, model: string) => {
    services.settingsStore.setModel(model);
  });
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_THEME, async (_event, theme: "light" | "dark" | "system") => {
    services.settingsStore.setTheme(theme);
  });
  ipcMain.handle(
    IPC_CHANNELS.SETTINGS_SET_FONT_FAMILY,
    async (_event, fontFamily: "space-grotesk" | "segoe-ui" | "ibm-plex-sans" | "georgia") => {
      services.settingsStore.setFontFamily(fontFamily);
    }
  );
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_FONT_WEIGHT, async (_event, fontWeight: 400 | 500 | 600 | 700) => {
    services.settingsStore.setFontWeight(fontWeight);
  });
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_FONT_SIZE, async (_event, fontSizePx: number) => {
    services.settingsStore.setFontSizePx(fontSizePx);
  });
  ipcMain.handle(
    IPC_CHANNELS.SETTINGS_SET_COLOR_PALETTE,
    async (_event, colorPalette: "sky-cream" | "pink-mint" | "aqua-lilac" | "green-peach" | "ice-sun") => {
      services.settingsStore.setColorPalette(colorPalette);
    }
  );
  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET_STRICT_ACCURACY, async (_event, strictAccuracy: boolean) => {
    services.settingsStore.setStrictAccuracy(strictAccuracy);
  });
};

const mapGeminiError = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (lower.includes("resource_exhausted") || (lower.includes("429") && lower.includes("quota"))) {
    return "Gemini API da het quota hoac vuot gioi han chi tieu. Vui long kiem tra billing/usage trong Google AI Studio.";
  }

  if (lower.includes("429")) {
    return "Gemini API dang bi rate limit. Vui long doi it giay roi thu lai.";
  }

  if (lower.includes("401") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return "Gemini API key khong hop le. Vui long kiem tra lai key.";
  }

  if (lower.includes("permission_denied") || lower.includes("403")) {
    return "Gemini API bi tu choi truy cap (403). Kiem tra project, quyen, hoac khu vuc duoc ho tro.";
  }

  if (
    lower.includes("not_found") ||
    (lower.includes("model") && lower.includes("not found")) ||
    (lower.includes("models/") && lower.includes("404"))
  ) {
    return "Model AI khong hop le. Vao Cai dat, dat model la gemini-2.5-flash, luu lai roi thu lai.";
  }

  if (lower.includes("modality") && lower.includes("audio")) {
    return "Model hien tai khong ho tro tao audio. Thu lai sau hoac doi sang TTS model Gemini.";
  }

  if (lower.includes("did not return audio data")) {
    return "AI khong tra ve du lieu audio hop le. Vui long thu lai.";
  }

  if (lower.includes("500")) {
    return "Gemini tam thoi loi he thong (500). Vui long thu lai sau vai giay.";
  }

  return message;
};

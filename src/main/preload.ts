import { contextBridge, ipcRenderer } from "electron";
import type { DesktopApi } from "../shared/api";

const IPC_CHANNELS = {
  DASHBOARD_GET_STATS: "dashboard:get-stats",
  VOCABULARY_LIST: "vocabulary:list",
  VOCABULARY_GET: "vocabulary:get",
  VOCABULARY_ADD: "vocabulary:add",
  VOCABULARY_UPDATE: "vocabulary:update",
  VOCABULARY_DELETE: "vocabulary:delete",
  VOCABULARY_TAGS: "vocabulary:tags",
  DECK_LIST: "deck:list",
  DECK_CREATE: "deck:create",
  IMPORT_VOCAB: "vocabulary:import",
  EXPORT_BACKUP: "backup:export",
  IMPORT_BACKUP: "backup:import",
  PICK_IMPORT_FILE: "dialog:pick-import-file",
  PICK_EXPORT_BACKUP_FILE: "dialog:pick-export-backup-file",
  PICK_IMPORT_BACKUP_FILE: "dialog:pick-import-backup-file",
  REVIEW_DUE: "review:due",
  REVIEW_SUBMIT: "review:submit",
  QUIZ_CREATE: "quiz:create",
  AI_RUN_PROMPT: "ai:run-prompt",
  AI_ENRICH_DRAFT: "ai:enrich-draft",
  AI_SPEAK_WORD: "ai:speak-word",
  AI_LOOKUP_DICTIONARY: "ai:lookup-dictionary",
  SETTINGS_GET: "settings:get",
  SETTINGS_SET_API_KEY: "settings:set-api-key",
  SETTINGS_SET_MODEL: "settings:set-model",
  SETTINGS_SET_THEME: "settings:set-theme",
  SETTINGS_SET_FONT_FAMILY: "settings:set-font-family",
  SETTINGS_SET_FONT_WEIGHT: "settings:set-font-weight",
  SETTINGS_SET_FONT_SIZE: "settings:set-font-size",
  SETTINGS_SET_COLOR_PALETTE: "settings:set-color-palette",
  SETTINGS_SET_STRICT_ACCURACY: "settings:set-strict-accuracy"
} as const;

const api: DesktopApi = {
  dashboard: {
    getStats: () => ipcRenderer.invoke(IPC_CHANNELS.DASHBOARD_GET_STATS)
  },
  vocabulary: {
    list: (filters) => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_LIST, filters),
    get: (id) => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_GET, id),
    add: (input) => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_ADD, input),
    update: (id, patch) => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_UPDATE, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_DELETE, id),
    listTags: () => ipcRenderer.invoke(IPC_CHANNELS.VOCABULARY_TAGS),
    listDecks: () => ipcRenderer.invoke(IPC_CHANNELS.DECK_LIST),
    createDeck: (name, description) => ipcRenderer.invoke(IPC_CHANNELS.DECK_CREATE, name, description),
    importFromFile: (filePath, deckId) => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_VOCAB, filePath, deckId),
    exportBackup: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_BACKUP, filePath),
    importBackup: (filePath) => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_BACKUP, filePath),
    pickImportFile: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_IMPORT_FILE),
    pickExportBackupFile: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_EXPORT_BACKUP_FILE),
    pickImportBackupFile: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_IMPORT_BACKUP_FILE)
  },
  practice: {
    getDueWords: (limit) => ipcRenderer.invoke(IPC_CHANNELS.REVIEW_DUE, limit),
    createQuestion: (mode, vocabularyId) => ipcRenderer.invoke(IPC_CHANNELS.QUIZ_CREATE, mode, vocabularyId),
    submitReview: (input) => ipcRenderer.invoke(IPC_CHANNELS.REVIEW_SUBMIT, input)
  },
  ai: {
    runPrompt: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_RUN_PROMPT, input),
    enrichDraft: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_ENRICH_DRAFT, input),
    speakWord: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_SPEAK_WORD, input),
    lookupDictionary: (input) => ipcRenderer.invoke(IPC_CHANNELS.AI_LOOKUP_DICTIONARY, input)
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
    setApiKey: (apiKey) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_API_KEY, apiKey),
    setModel: (model) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_MODEL, model),
    setTheme: (theme) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_THEME, theme),
    setFontFamily: (fontFamily) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_FONT_FAMILY, fontFamily),
    setFontWeight: (fontWeight) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_FONT_WEIGHT, fontWeight),
    setFontSizePx: (fontSizePx) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_FONT_SIZE, fontSizePx),
    setColorPalette: (colorPalette) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_COLOR_PALETTE, colorPalette),
    setStrictAccuracy: (strictAccuracy) =>
      ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_STRICT_ACCURACY, strictAccuracy)
  }
};

contextBridge.exposeInMainWorld("api", api);

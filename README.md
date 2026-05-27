# Vocab Desktop App

Desktop app hoc tu vung tieng Anh chay local voi:
- Electron
- React + TypeScript
- SQLite (Node built-in `node:sqlite`)

## Features

1. Vocabulary Management
- Add/Edit/Delete word
- Meaning, phonetic, part of speech, example, note, tags
- Import CSV/Excel (`.csv`, `.xlsx`, `.xls`)
- Export/restore backup JSON

2. Practice
- Flashcard
- Multiple Choice
- Typing
- Fill in the blank
- Simple SRS update (`again/hard/good/easy`) + `nextReviewAt`

3. AI Assistant (Gemini API via main process)
- Explain word
- Generate examples
- Create quiz questions
- Correct sentence
- Collocations
- Synonym/antonym
- Translate + explain
- Pronounce selected word (Gemini TTS)
- AI cache in local DB (`ai_cache`) to reduce cost

4. Settings
- Store Gemini API key in main process (encrypted when OS encryption is available)
- Model and theme settings
- Backup/restore controls

## Project Structure

```text
src/
  renderer/       React UI
  main/           Electron main + preload + IPC
  application/    Service layer + quiz strategies
  domain/         Domain entities
  infrastructure/ SQLite, file import/export, Gemini adapter
  shared/         Shared types + IPC contracts
```

## Run

```bash
npm install
npm run typecheck
npm run dev
```

Build:

```bash
npm run build
```

## Notes

- Current DB adapter uses `node:sqlite` (experimental API in Node). It works in Node 24+.
- If your Electron runtime does not expose `node:sqlite`, replace adapter with `better-sqlite3` or `sqlite3` in `src/infrastructure/database`.
- To set Gemini key once in code, edit `src/main/GeminiKeyConfig.ts` and put key in `CODE_GEMINI_API_KEY`.

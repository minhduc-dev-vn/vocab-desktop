# AGENT CONTEXT

## 2026-05-24 - Step 1
1. Current objective
- Bootstrap a new local desktop vocabulary app using Electron + React + TypeScript + SQLite.

2. Files read
- None (new project).

3. Files modified
- `AGENT_CONTEXT.md` (created).

4. Technical decisions
- New project folder: `vocab-desktop-app`.
- Layered architecture: renderer/main/application/domain/infrastructure/shared.

5. Errors and handling
- None.

6. Test/lint/build run
- None yet.

7. Next work
- Create project scaffold and build configs.

## 2026-05-24 - Step 2
1. Current objective
- Complete scaffold and toolchain configuration.

2. Files read
- `AGENT_CONTEXT.md`

3. Files modified
- `package.json`
- `tsconfig.json`
- `tsconfig.main.json`
- `tsconfig.renderer.json`
- `vite.config.ts`
- `.gitignore`
- `src/renderer/index.html`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Build pipeline:
  - Renderer: Vite + React.
  - Main/preload/application: TypeScript compile to `dist/main`.
- Dev workflow uses `concurrently`, `wait-on`, and Electron runtime after renderer/main are ready.

5. Errors and handling
- Initial context file had encoding artifacts; replaced with ASCII-safe content.

6. Test/lint/build run
- None yet (dependencies not installed yet).

7. Next work
- Implement domain types, SQLite schema/repository, services, IPC/preload bridge.
- Build React pages and feature flows.

## 2026-05-24 - Step 3
1. Current objective
- Implement backend architecture, local database, and IPC bridge.

2. Files read
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/infrastructure/database/sqlite.ts`

3. Files modified
- Shared/domain: `src/shared/types.ts`, `src/shared/ipc.ts`, `src/shared/api.ts`, `src/domain/*`
- Database: `src/infrastructure/database/migrations/001_initial.sql`, `src/infrastructure/database/schema.ts`, `src/infrastructure/database/sqlite.ts`, `src/infrastructure/database/SQLiteRepository.ts`
- Services: `src/application/VocabularyService.ts`, `src/application/ReviewService.ts`, `src/application/QuizService.ts`, `src/application/AIService.ts`
- Quiz patterns: `src/application/QuizStrategyFactory.ts`, `src/application/strategies/*`
- Infra adapters: `src/infrastructure/ai/OpenAIAdapter.ts`, `src/infrastructure/file/FileImportExport.ts`
- Electron main: `src/main/main.ts`, `src/main/preload.ts`, `src/main/SettingsStore.ts`, `src/main/createAppServices.ts`, `src/main/ipc/registerIpcHandlers.ts`

4. Technical decisions
- Kept Repository + Service Layer + Strategy + Factory + Adapter patterns.
- API key is handled only in main process (`SettingsStore`), not in renderer.
- Added `ai_cache` check-before-call flow in `AIService`.

5. Errors and handling
- Runtime risk detected: TS path aliases do not resolve in plain `tsc` output for Electron main.
- Fixed by converting all backend/main imports to relative paths.

6. Test/lint/build run
- Not run at this step.

7. Next work
- Build renderer pages and connect UI to preload API.
- Install dependencies and run typecheck/build.

## 2026-05-24 - Step 4
1. Current objective
- Finalize renderer UI and verify compile/build.

2. Files read
- `AGENT_CONTEXT.md`
- `src/infrastructure/database/SQLiteRepository.ts`

3. Files modified
- Renderer app shell/state: `src/renderer/main.tsx`, `src/renderer/App.tsx`, `src/renderer/vite-env.d.ts`, `src/renderer/hooks/useAppStore.ts`
- Renderer UI: `src/renderer/components/PageHeader.tsx`, `src/renderer/components/StatCard.tsx`, `src/renderer/pages/*`, `src/renderer/styles/app.css`
- Config/deps: `package.json`
- Database backend adjustments: `src/infrastructure/database/sqlite.ts`, `src/infrastructure/database/SQLiteRepository.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Replaced `better-sqlite3` with Node built-in `node:sqlite` to avoid native addon install failures on Node 24.
- Added manual transaction helper in repository (`BEGIN/COMMIT/ROLLBACK`).
- Implemented full screens: Dashboard, Vocabulary Library, Add Vocabulary, Practice, AI Assistant, Settings.

5. Errors and handling
- `npm install` failed on `better-sqlite3` native build (missing C++ toolchain / Node 24 binary mismatch).
- Fixed by removing `better-sqlite3` dependency and adapting database layer to `node:sqlite`.
- `npm run build` initially failed in sandbox (`spawn EPERM` from Vite/esbuild).
- Re-ran build with elevated permission and build passed.

6. Test/lint/build run
- `npm install`: pass (after dependency change).
- `npm run typecheck`: pass.
- `npm run build`: pass (with elevated permission).

7. Next work
- Optional: add unit tests for SRS calculation and quiz strategy outputs.
- Optional: add packaging scripts (electron-builder/forge) for distributable installers.

## 2026-05-24 - Step 5
1. Current objective
- Add quick-start and architecture docs for handoff/use.

2. Files read
- None.

3. Files modified
- `README.md`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Documented current SQLite adapter choice (`node:sqlite`) and where to swap DB adapter if needed.

5. Errors and handling
- None.

6. Test/lint/build run
- No additional runs in this step.

7. Next work
- Optional: add installer packaging + automated tests.

## 2026-05-24 - Step 6
1. Current objective
- Final polish before handoff.

2. Files read
- None.

3. Files modified
- `package.json`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Renamed script `dev:devmain` to `dev:main` for cleaner DX.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User can run `npm run dev` to start desktop app.

## 2026-05-24 - Step 7
1. Current objective
- Fix app startup issue reported after handoff.

2. Files read
- `dist/main/main/main.js`

3. Files modified
- `package.json`
- `src/main/main.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Corrected Electron main entry path to compiled output:
  - from `dist/main/main.js`
  - to `dist/main/main/main.js`
- Corrected production renderer path in main process:
  - from `../renderer/index.html`
  - to `../../renderer/index.html`

5. Errors and handling
- Verified root cause: Electron could not find main entry file (`MODULE_NOT_FOUND`).
- In agent environment, direct `npx electron .` still shows `app.whenReady` undefined due runtime mode constraints; this is environment-specific and not the original project path issue.

6. Test/lint/build run
- `npm run build`: pass.
- `npm run typecheck`: pass.

7. Next work
- Re-run `npm run dev` on user machine and check port/process conflicts if any.

## 2026-05-24 - Step 8
1. Current objective
- Fix intermittent red toast error: `Cannot read properties of undefined (reading 'dashboard')`.

2. Files read
- `src/renderer/hooks/useAppStore.ts`
- `src/renderer/App.tsx`

3. Files modified
- `src/renderer/hooks/useAppStore.ts`
- `src/renderer/App.tsx`
- `src/renderer/vite-env.d.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added runtime bridge readiness checks (`window.api` contract check) before calling dashboard/vocabulary/practice APIs.
- Added short wait/retry window during bootstrap to avoid false negatives when bridge is not immediately ready.
- Kept global type as `window.api` required, but used runtime-safe cast helper for readiness detection.

5. Errors and handling
- TypeScript errors appeared when marking `window.api` optional globally; reverted and used local runtime helper to avoid widespread null checks.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass.

7. Next work
- User restart app dev session and verify red toast no longer appears.

## 2026-05-24 - Step 9
1. Current objective
- Remove remaining bridge-init red toast in dev sessions.

2. Files read
- `package.json`

3. Files modified
- `package.json`
- `vite.config.ts`
- `src/renderer/hooks/useAppStore.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Dev startup hardening:
  - Clean `dist/main` before watch start.
  - Wait for both `main.js` and `preload.js`.
  - Wait for Vite-specific endpoint `http-get://localhost:5174/@vite/client` (instead of generic TCP check).
  - Use dedicated dev port `5174`.
- Renderer bootstrap hardening:
  - Retry bridge bootstrap a few times before surfacing final error.

5. Errors and handling
- Observed root risk: generic `tcp:5173` check can pass on unrelated process using the same port, causing mismatched renderer/bridge behavior.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User restarts dev session and verifies no bridge red toast.

## 2026-05-24 - Step 10
1. Current objective
- Fix "UI opens but features do not respond" behavior.

2. Files read
- `src/main/preload.ts`

3. Files modified
- `src/main/preload.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Removed runtime dependency from preload to `../shared/ipc` by inlining IPC channel constants in preload.
- Reason: preload must always initialize bridge; any missing dependent module during dev compile race can silently break all renderer actions.

5. Errors and handling
- None in this step.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass.

7. Next work
- User restarts app and verifies CRUD/practice/settings actions now work.

## 2026-05-24 - Step 11
1. Current objective
- Add Vietnamese UI language for the desktop app screens.

2. Files read
- `src/renderer/App.tsx`
- `src/renderer/pages/*.tsx`
- `src/application/strategies/*.ts`
- `src/main/ipc/registerIpcHandlers.ts`

3. Files modified
- `src/renderer/App.tsx`
- `src/renderer/index.html`
- `src/renderer/hooks/useAppStore.ts`
- `src/renderer/pages/DashboardPage.tsx`
- `src/renderer/pages/VocabularyPage.tsx`
- `src/renderer/pages/AddVocabularyPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/application/strategies/MultipleChoiceStrategy.ts`
- `src/application/strategies/TypingStrategy.ts`
- `src/application/strategies/FillBlankStrategy.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Localized UI labels/messages to Vietnamese across main navigation and pages.
- Localized practice question prompts generated from quiz strategies.
- Localized file dialog titles in Electron main process.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass.

7. Next work
- User restarts app and validates Vietnamese texts on all screens.

## 2026-05-24 - Step 12
1. Current objective
- Polish Vietnamese localization with full accented text for better UX.

2. Files read
- `src/renderer/App.tsx`
- `src/renderer/pages/*.tsx`
- `src/renderer/hooks/useAppStore.ts`

3. Files modified
- `src/renderer/App.tsx`
- `src/renderer/index.html`
- `src/renderer/pages/DashboardPage.tsx`
- `src/renderer/pages/VocabularyPage.tsx`
- `src/renderer/pages/AddVocabularyPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/hooks/useAppStore.ts`
- `src/application/strategies/MultipleChoiceStrategy.ts`
- `src/application/strategies/TypingStrategy.ts`
- `src/application/strategies/FillBlankStrategy.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Use accented Vietnamese for all user-facing UI labels/messages.
- Keep code identifiers/DB schema unchanged; only localization text/prompt strings were updated.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass.

7. Next work
- User restart app and verify all pages render Vietnamese text correctly.

## 2026-05-24 - Step 13
1. Current objective
- Support storing OpenAI API key once in code (no repeated UI input).

2. Files read
- `src/main/SettingsStore.ts`

3. Files modified
- `src/main/OpenAIKeyConfig.ts`
- `src/main/SettingsStore.ts`
- `README.md`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added code-level key source in main process (`CODE_OPENAI_API_KEY`), with priority:
  1) env var `OPENAI_API_KEY` (if set)
  2) code constant `CODE_OPENAI_API_KEY`
  3) key saved in app settings

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass.

7. Next work
- User adds key in `src/main/OpenAIKeyConfig.ts` and restarts app.

## 2026-05-24 - Step 14
1. Current objective
- Handle AI assistant quota errors with clearer Vietnamese messages.

2. Files read
- `src/main/ipc/registerIpcHandlers.ts`

3. Files modified
- `src/main/ipc/registerIpcHandlers.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Wrapped AI IPC handler with error mapping for common OpenAI cases:
  - 429 quota exceeded
  - 429 rate limit
  - 401 invalid key
- Return user-friendly Vietnamese messages instead of raw SDK error blocks.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User re-run app and verify AI error toast is clearer.

## 2026-05-24 - Step 15
1. Current objective
- Migrate AI provider from OpenAI to Gemini API.

2. Files read
- `src/application/AIService.ts`
- `src/infrastructure/ai/OpenAIAdapter.ts`
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`

3. Files modified
- `package.json`
- `package-lock.json`
- `src/application/AIService.ts`
- `src/infrastructure/ai/GeminiAdapter.ts` (new)
- `src/infrastructure/ai/OpenAIAdapter.ts` (deleted)
- `src/main/GeminiKeyConfig.ts` (new)
- `src/main/OpenAIKeyConfig.ts` (compat wrapper)
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/pages/SettingsPage.tsx`
- `README.md`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Use official Google GenAI SDK (`@google/genai`) with `generateContent`.
- Keep structured JSON output using Gemini `responseMimeType: application/json` + `responseSchema`.
- Default model changed to `gemini-2.5-flash`.
- API key source priority:
  1) `GEMINI_API_KEY`
  2) `GOOGLE_API_KEY`
  3) `CODE_GEMINI_API_KEY` in code
  4) settings UI stored key fallback
- Added Gemini-specific error mapping and fixed missing `await` in AI IPC try/catch.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM`; reran with elevated permission and passed.

6. Test/lint/build run
- `npm install`: pass (added `@google/genai`, removed `openai`).
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User sets Gemini key in `src/main/GeminiKeyConfig.ts` and restart app to test AI Assistant.

## 2026-05-24 - Step 16
1. Current objective
- Fix AI Assistant runtime error after Gemini migration: model not found (`gpt-4.1-mini` on Gemini API).

2. Files read
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/application/AIService.ts`
- `src/infrastructure/ai/GeminiAdapter.ts`
- `src/renderer/pages/SettingsPage.tsx`

3. Files modified
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added model normalization in `SettingsStore`:
  - Accept Gemini models (`gemini-*`).
  - Convert `models/gemini-*` to `gemini-*`.
  - Fallback to default `gemini-2.5-flash` for legacy/non-Gemini values (e.g. `gpt-4.1-mini`).
- Added user-friendly Gemini error mapping for model-not-found (404) to guide user to reset model in Settings.

5. Errors and handling
- Build in sandbox failed with `spawn EPERM` from Vite/esbuild.
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User restarts app, opens Settings to confirm model is `gemini-2.5-flash`, then retests AI Assistant.

## 2026-05-24 - Step 17
1. Current objective
- Change AI Assistant output from raw JSON view to chat-style conversation UI.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/styles/app.css`
- `src/shared/types.ts`
- `src/renderer/hooks/useAppStore.ts`

3. Files modified
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept backend AI response format unchanged (structured JSON + cache) for compatibility.
- Converted response to readable chat text per prompt type in renderer.
- Added local chat history with user/assistant bubbles, loading state, clear chat action, and cache/new badge.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` from Vite/esbuild.
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User opens AI Assistant page and validates chat-style output for all prompt modes.

## 2026-05-24 - Step 18
1. Current objective
- Update AI Assistant display text to proper Vietnamese with diacritics.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `AGENT_CONTEXT.md`

3. Files modified
- `src/renderer/pages/AssistantPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept chat UI logic unchanged; only updated user-facing labels/messages and response section titles to Vietnamese with accents.
- Preserved data flow and formatting functions to avoid behavior regressions.

5. Errors and handling
- Found mojibake/encoding-broken strings in Assistant page text.
- Replaced file content with clean UTF-8 Vietnamese strings.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User reopens app and verifies Assistant page labels/messages show proper Vietnamese accents.

## 2026-05-25 - Step 19
1. Current objective
- Fix "English support" in Add Vocabulary page so AI can assist while user is filling the form.

2. Files read
- `src/renderer/pages/AddVocabularyPage.tsx`
- `src/application/AIService.ts`
- `src/main/preload.ts`
- `src/shared/ipc.ts`
- `src/shared/api.ts`
- `src/shared/types.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/App.tsx`

3. Files modified
- `src/shared/types.ts`
- `src/shared/ipc.ts`
- `src/shared/api.ts`
- `src/main/preload.ts`
- `src/application/AIService.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/pages/AddVocabularyPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added new AI IPC endpoint `ai:enrich-draft` dedicated for Add Vocabulary form.
- Kept existing `ai:run-prompt` unchanged for Assistant page.
- New `AIService.enrichDraft` calls Gemini directly from form data (word + optional existing fields), so user does not need saved `vocabularyId` first.
- Add Vocabulary UI now calls `window.api.ai.enrichDraft`, auto-fills missing fields (meaning/phonetic/example/note/tags), and keeps user-entered values when already present.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User validates Add Vocabulary flow:
  1) type a word
  2) click AI support
  3) review auto-filled fields
  4) save vocabulary.

## 2026-05-26 - Step 20
1. Current objective
- Implement vocabulary pronunciation feature using Gemini TTS in AI Assistant.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/application/AIService.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`

3. Files modified
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/main/preload.ts`
- `src/infrastructure/ai/GeminiTtsAdapter.ts` (new)
- `src/application/AIService.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/pages/AssistantPage.tsx`
- `README.md`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added new IPC endpoint `ai:speak-word` for TTS from renderer through main process.
- Implemented `GeminiTtsAdapter` using `@google/genai` `generateContent` with:
  - `responseModalities: ["AUDIO"]`
  - `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`
  - model fallback order: `gemini-3.1-flash-tts-preview` then `gemini-2.5-flash-preview-tts`
- Added in-memory speech cache in `AIService` keyed by `word + voice + language`.
- In renderer, converts base64 PCM output to WAV (24kHz mono PCM16) before playback, so browser audio can play reliably.
- Added voice selector and pronunciation controls in Assistant UI.

5. Errors and handling
- TypeScript error when passing `Uint8Array<ArrayBufferLike>` directly into `Blob`.
- Fixed by copying bytes to strict `ArrayBuffer` before Blob creation.
- `npm run build` sandbox `spawn EPERM`; reran elevated and passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User tests pronunciation from Assistant page with selected words.
- If needed, extend feature to Add Vocabulary / Vocabulary Library pages with the same `speakWord` API.

## 2026-05-26 - Step 21
1. Current objective
- Improve Practice flow:
  - reload due list after each grading
  - add practice by tag/topic
  - add random practice by user-entered word count.

2. Files read
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/App.tsx`
- `src/application/ReviewService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`

3. Files modified
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/App.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added practice source selector with 3 modes:
  - due (SRS due words)
  - tag (fetch words by selected tag)
  - random (sample N words from full vocabulary list)
- Added explicit queue loader action:
  - due mode: reload due list
  - tag/random: create session queue on demand
- After each grading:
  - always call `onReloadDueWords()` to refresh due list immediately
  - in non-due sessions, remove current item from local queue
- Added `tags` prop from App to PracticePage.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User tests Practice page in all 3 modes and verifies:
  - due list refreshes after each rating
  - tag mode loads correct vocabulary
  - random mode respects input count.

## 2026-05-26 - Step 22
1. Current objective
- Make AI Assistant responses understandable for Vietnamese users (reduce English-only output).

2. Files read
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/renderer/pages/AssistantPage.tsx`

3. Files modified
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/renderer/pages/AssistantPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Updated AI prompts across all assistant modes to prioritize Vietnamese explanations and notes.
- Kept existing JSON schema keys for compatibility, but clarified output language requirements in prompts.
- Introduced AI cache versioning (`AI_CACHE_VERSION = 2`) in repository:
  - old cache entries (English-biased payloads) are treated as stale
  - app auto-regenerates new responses with updated Vietnamese prompts.
- Updated Assistant UI label from `Nghĩa đơn giản (EN)` to `Giải nghĩa dễ hiểu`.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User verifies AI Assistant now responds in Vietnamese for each prompt mode.

## 2026-05-26 - Step 23
1. Current objective
- Fix AI Assistant returning hard-to-understand English responses.

2. Files read
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/renderer/pages/AssistantPage.tsx`

3. Files modified
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/renderer/pages/AssistantPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Strengthened AI prompts to prioritize Vietnamese output across all assistant modes.
- Kept schema keys unchanged for compatibility with existing renderer parsing.
- Added AI cache version wrapper in repository (`AI_CACHE_VERSION = 2`) so older English-biased cache entries are invalidated automatically.
- Updated explain-mode label in Assistant UI to Vietnamese-friendly wording.

5. Errors and handling
- `npm run build` failed in sandbox (`spawn EPERM` from Vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User retests AI Assistant and verifies responses are Vietnamese-first on new requests.

## 2026-05-26 - Step 24
1. Current objective
- Keep AI Assistant chat history when switching to other tabs and back.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/App.tsx`
- `AGENT_CONTEXT.md`

3. Files modified
- `src/renderer/pages/AssistantPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added session persistence in Assistant page using `sessionStorage` key `assistant-session-v1`.
- Persisted and restored:
  - `messages`
  - `promptType`
  - `userInput`
  - `voiceName`
- Added safe parsing/validation for restored session data to prevent runtime issues from malformed storage content.
- Kept behavior scoped to current app session (no backend/database schema changes needed).

5. Errors and handling
- TypeScript type issue in message normalization (`null` in mapped array).
- Rewrote normalization logic using explicit loop and typed push.
- `npm run build` sandbox `spawn EPERM`; reran elevated and build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User verifies chat history remains after navigating away from Assistant and returning.

## 2026-05-26 - Step 25
1. Current objective
- Add vocabulary `level` (`easy`, `medium`, `hard`) and support practice-by-level mode.

2. Files read
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/renderer/hooks/useAppStore.ts`
- `src/application/VocabularyService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/infrastructure/database/schema.ts`
- `src/infrastructure/database/sqlite.ts`
- `src/infrastructure/database/migrations/001_initial.sql`
- `src/infrastructure/file/FileImportExport.ts`
- `src/renderer/pages/AddVocabularyPage.tsx`
- `src/renderer/pages/VocabularyPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/App.tsx`

3. Files modified
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/renderer/hooks/useAppStore.ts`
- `src/application/VocabularyService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/infrastructure/database/schema.ts`
- `src/infrastructure/database/sqlite.ts`
- `src/infrastructure/database/migrations/001_initial.sql`
- `src/infrastructure/file/FileImportExport.ts`
- `src/renderer/pages/AddVocabularyPage.tsx`
- `src/renderer/pages/VocabularyPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/App.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added `VocabularyLevel` type and `level` field to `VocabularyItem`/`VocabularyInput`.
- Database:
  - Added `level` column to `vocabulary_items` schema (default `medium`).
  - Added runtime migration guard in `SQLiteDatabase.migrate()` to `ALTER TABLE` old DBs that do not have `level`.
  - Repository now reads/writes/filters by `level`, with safe normalization fallback to `medium`.
- Import/Export:
  - CSV/Excel import now accepts level columns (`level`, `Level`, `difficulty`, `Difficulty`), fallback `medium`.
  - Backup import normalizes missing/invalid levels to `medium`.
- UI:
  - Add Vocabulary: added level selector.
  - Vocabulary Library: added level column, level filter, and level edit selector.
  - Practice: added source mode `Theo level` and queue loading by selected level.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User verifies:
  - add/edit/filter vocabulary by level in Library
  - practice queue generation by level
  - old data still readable with default level `medium`.

## 2026-05-26 - Step 26
1. Current objective
- Add typography customization: font family, font weight, and global font size from Settings.

2. Files read
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/ipc.ts`
- `src/shared/api.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`

3. Files modified
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/ipc.ts`
- `src/shared/api.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Persist typography in `SettingsStore`:
  - `fontFamily`: `space-grotesk | segoe-ui | ibm-plex-sans | georgia`
  - `fontWeight`: `400 | 500 | 600 | 700`
  - `fontSizePx`: clamped `13..22`
- Exposed new settings IPC and preload bridge methods:
  - `settings:set-font-family`
  - `settings:set-font-weight`
  - `settings:set-font-size`
- Applied settings globally using CSS variables on `document.documentElement`:
  - `--app-font-family`
  - `--app-font-weight`
  - `--app-font-size`
- Added typography controls in Settings UI and applied updates immediately after save.

5. Errors and handling
- None so far in this step.

6. Test/lint/build run
- Not run yet in this step.

7. Next work
- Run typecheck/build and fix any typing/runtime issues if found.

## 2026-05-26 - Step 27
1. Current objective
- Validate the typography customization changes and finalize handoff.

2. Files read
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/api.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`

3. Files modified
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept typography application centralized in `App.tsx` via CSS variables and reused settings IPC for persistence.
- Did not add additional storage tables or migrations; typography is part of existing `settings.json`.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild), same environment limitation as earlier steps.
- Re-ran build with elevated permission and build passed.
- Attempted `git diff` checks but workspace is not a git repository in this environment.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User restarts app and verifies:
  - đổi font chữ trong Cài đặt áp dụng ngay
  - đổi font-weight áp dụng ngay
  - kéo thanh font-size thay đổi cỡ chữ toàn app.

## 2026-05-26 - Step 28
1. Current objective
- Add customizable color palettes (pastel style) in Settings and apply colors globally at runtime.

2. Files read
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`

3. Files modified
- `src/main/SettingsStore.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/main/preload.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`
- `src/renderer/theme/appearance.ts` (new)
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added persistent `colorPalette` setting in `settings.json` with enum:
  - `sky-cream`
  - `pink-mint`
  - `aqua-lilac`
  - `green-peach`
  - `ice-sun`
- Added IPC/preload API: `settings:set-color-palette`.
- Created renderer appearance module (`theme/appearance.ts`) to centralize:
  - typography apply
  - palette variable apply
  - palette option metadata for Settings UI
- Converted key CSS hardcoded colors to variables (sidebar/nav/accents/table header/chat user bubble/toast), so palette change is visible across pages.
- Settings now includes palette swatch selector and saves with other appearance settings.

5. Errors and handling
- None in implementation step.

6. Test/lint/build run
- Not run yet in this step.

7. Next work
- Run typecheck/build and verify palette switching works immediately in app.

## 2026-05-26 - Step 29
1. Current objective
- Validate new color palette feature with compile/build checks.

2. Files read
- `AGENT_CONTEXT.md`

3. Files modified
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept palette application in renderer runtime via CSS variables (no database schema changes).

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission and build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User verifies palette switching in Settings and checks consistency across Dashboard, Vocabulary, Practice, Assistant.

## 2026-05-26 - Step 30
1. Current objective
- Fix theme mode not applying in Settings (`light/dark/system`) and confirm behavior with color palette.

2. Files read
- `src/renderer/theme/appearance.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`
- `src/shared/api.ts`

3. Files modified
- `src/shared/api.ts`
- `src/renderer/theme/appearance.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Root cause: `theme` setting was saved but never applied in renderer.
- Introduced layered appearance model:
  - Layer 1: `colorPalette` controls accent identity (brand/sidebar/accent colors).
  - Layer 2: `theme` controls light/dark neutrals and surfaces.
- Added `resolveThemeMode` with `system` support via `matchMedia`.
- Added runtime listener for OS theme changes when using `system` mode.
- Converted key hardcoded surface colors in CSS to variables so dark mode visibly works.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (Vite/esbuild).
- Re-ran build with elevated permission and build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User verifies theme + palette combinations in Settings and confirms UI contrast/readability.

## 2026-05-26 - Step 31
1. Current objective
- Hide settings text `Luu an to�n...` and hide `Gemini model` field in Settings UI.

2. Files read
- `src/renderer/pages/SettingsPage.tsx`

3. Files modified
- `src/renderer/pages/SettingsPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Removed `Gemini model` UI controls and removed renderer-side `model` state/update path.
- Kept backend model setting support unchanged; only hidden from Settings screen.
- Removed helper text under API key as requested.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User verifies updated Settings layout and save flow.

## 2026-05-26 - Step 32
1. Current objective
- Ensure Fill in the Blank practice displays English sentence/prompt instead of Vietnamese.

2. Files read
- `src/application/strategies/FillBlankStrategy.ts`
- `src/renderer/pages/PracticePage.tsx`

3. Files modified
- `src/application/strategies/FillBlankStrategy.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Rewrote fill-blank prompt to English: `Fill in the blank with the correct ...`.
- Only use user example if it is likely English and contains the target word.
- Added English fallback sentence templates by part of speech (noun/verb/adjective/adverb/other).
- Included meaning hint in fallback as `(Meaning: ...)` for context.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User retests Fill in the Blank with words that have/without English example sentences.

## 2026-05-26 - Step 33
1. Current objective
- Add replay capability in Practice so words do not disappear after finishing due list.

2. Files read
- `src/renderer/pages/PracticePage.tsx`

3. Files modified
- `src/renderer/pages/PracticePage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added new practice source: `�n l?i to�n b?` (`source = all`).
- Added action button in empty due state: `�n l?i to�n b? t? v?ng`.
- Replay session loads full vocabulary via `window.api.vocabulary.list()` and continues practice normally.
- Kept SRS due mode unchanged; replay is explicit and user-triggered.
- Rewrote `PracticePage.tsx` with clean UTF-8 text to avoid mojibake issues.

5. Errors and handling
- Existing file had encoding artifacts that made targeted patching unstable.
- Resolved by rewriting page file content with equivalent logic plus new replay feature.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User verifies due-empty screen and replay-all flow in Practice page.

## 2026-05-26 - Step 34
1. Current objective
- Analyze TOEIC source text file and import vocabulary into app database with full fields (word, meaning, level, phonetic, part of speech, example, note, tags).

2. Files read
- `983883709-B?ng-T?-V?ng-Lc-M?i-Nh?t-Toeic-2026.txt`
- `src/infrastructure/database/sqlite.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/application/VocabularyService.ts`
- `src/infrastructure/file/FileImportExport.ts`
- `src/main/createAppServices.ts`

3. Files modified
- `scripts/import-toeic-2026.js` (new)
- `AGENT_CONTEXT.md`

4. Technical decisions
- Built custom parser for PDF-extracted text using fixed column offsets:
  - meaning column start: 56
  - example column start: 80
- Parsed fields from each row:
  - `word`, `phonetic`, `partOfSpeech`, `meaning`, `example`
- Added metadata:
  - deck: `TOEIC ETS 2026 LC`
  - tags: `toeic`, `ets2026`, `lc`, `lc-test-XX`
  - note: source line and deep-vocab notes from `G�C T? V?NG CHUY�N S�U`
- Level mapping:
  - starred words (`*`) => `easy`
  - words with deep-note explanation => `hard`
  - others => `medium`
- Import script is idempotent for same deck by `word+meaning` (skip existing duplicates).

5. Errors and handling
- Initial import failed with `attempt to write a readonly database` due sandbox/AppData write restrictions.
- Re-ran import with elevated permission and import succeeded.

6. Test/lint/build run
- Ran import script:
  - `node scripts/import-toeic-2026.js` (elevated) => success.
- Post-import DB verification query => success.

7. Next work
- User verifies new deck `TOEIC ETS 2026 LC` in app and checks random entries in Vocabulary Library.

## 2026-05-26 - Step 35
1. Current objective
- Analyze and correct TOEIC tags so filtering is more meaningful and consistent.

2. Files read
- `scripts/import-toeic-2026.js`
- Existing tag distribution from app DB (`vocab-app.db`)

3. Files modified
- `scripts/import-toeic-2026.js`
- `scripts/retag-toeic-2026.js` (new)
- `AGENT_CONTEXT.md`

4. Technical decisions
- Reworked tag taxonomy for TOEIC deck:
  - source tags: `toeic`, `toeic-lc`, `ets-2026`
  - test tags: `lc-test-01..10`
  - difficulty tags: `toeic-basic`, `toeic-core`, `toeic-advanced`
  - POS tags: `pos-noun`, `pos-verb`, `pos-adjective`, `pos-adverb`, `pos-other`
- Updated import script so future imports use the new tag taxonomy.
- Added dedicated retag script to normalize existing imported records in DB without reimport.

5. Errors and handling
- Direct DB retag run failed in sandbox (`attempt to write a readonly database`).
- Re-ran with elevated permission and update succeeded.

6. Test/lint/build run
- `node scripts/retag-toeic-2026.js` (elevated): success, updated 799 words.
- `npm run typecheck`: pass.

7. Next work
- User verifies tag filters in Vocabulary/Practice UI and confirms preferred taxonomy.

## 2026-05-26 - Step 36
1. Current objective
- Replace old TOEIC tags (`lc-test-*`, `ets-2026`, `general`, `pos-*`, `toeic-*`) with topic-based tags only.

2. Files read
- `scripts/import-toeic-2026.js`
- `scripts/retag-toeic-2026.js`
- `AGENT_CONTEXT.md`

3. Files modified
- `scripts/import-toeic-2026.js`
- `scripts/retag-toeic-2026.js`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Switched import tag logic to topic inference from `word + meaning + example + note`.
- New topic tags:
  - `finance-accounting`
  - `hr-recruitment`
  - `sales-marketing`
  - `office-admin`
  - `meetings-communication`
  - `travel-transport`
  - `logistics-shipping`
  - `technology`
  - `manufacturing-facility`
  - `legal-compliance`
  - `hospitality-food`
  - `health-safety`
  - fallback `business-daily`
- Retag script now removes legacy tags via regex and rewrites tags for deck `TOEIC ETS 2026 LC`.

5. Errors and handling
- Retag failed in sandbox with `attempt to write a readonly database`.
- Re-ran retag with elevated permission to write AppData DB.

6. Test/lint/build run
- `node scripts/retag-toeic-2026.js` (elevated): pass, updated 799 words.
- Verified no legacy tags remain in TOEIC deck.
- `npm run typecheck`: pass.

7. Next work
- User verifies tag dropdown in Vocabulary/Practice now shows topic tags only.

## 2026-05-26 - Step 37
1. Current objective
- Update Practice feature: add `Next` navigation, flashcard flip animation with pronunciation, and `Hint` for typing/fill-blank.

2. Files read
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/styles/app.css`
- `src/renderer/pages/AssistantPage.tsx`
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/main/preload.ts`
- `src/main/ipc/registerIpcHandlers.ts`

3. Files modified
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Rewrote Practice page with clean UTF-8 Vietnamese text and stable state reset per question.
- Added global `Next` button for all practice modes to move to next vocabulary item.
- Flashcard mode:
  - Added 3D flip card animation (front/back).
  - Back side shows word, Vietnamese meaning, phonetic, example.
  - Added voice selector + pronunciation button using existing `window.api.ai.speakWord`.
- Typing and Fill-blank modes:
  - Added `Hint (+1 k� t?)` button.
  - Hint reveals one more character each click.
  - Max hint = `ceil(number_of_letters / 2)`.
  - Shows visual masked hint and current hint usage (`used/max`).

5. Errors and handling
- No runtime/tooling errors in this step.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User validates UX in Practice page for all 4 modes and confirms desired hint/voice behavior.

## 2026-05-26 - Step 38
1. Current objective
- Add `Back` button in Practice and change flashcard flip direction from horizontal to top-down vertical.

2. Files read
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/styles/app.css`

3. Files modified
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added local practice history stack (`history`) to support going back to previous vocabulary in current session.
- Added `Back` button in practice action row:
  - disabled when no history.
  - restores previous word and resets answer/hint/audio state.
- Kept `Next` behavior unchanged except it now pushes current word into history first.
- Updated flashcard animation axis:
  - from `rotateY` to `rotateX` with `transform-origin: top center`.
  - results in flip direction from top to bottom.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User validates Back/Next flow and flashcard vertical flip UX.

## 2026-05-26 - Step 39
1. Current objective
- Correct flashcard flip axis to horizontal symmetry axis through card center.

2. Files read
- `src/renderer/styles/app.css`

3. Files modified
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept vertical flip (`rotateX`) but changed pivot from `top center` to `center center`.
- This matches �xoay quanh tr?c d?i x?ng n?m ngang� (horizontal axis through center).

5. Errors and handling
- None.

6. Test/lint/build run
- Not required (CSS-only change).

7. Next work
- User validates flashcard flip feel; if needed adjust rotation timing/easing.

## 2026-05-26 - Step 40
1. Current objective
- Add a new dictionary lookup feature (`Tra t? di?n`) for free-form English words.

2. Files read
- `src/renderer/App.tsx`
- `src/application/AIService.ts`
- `src/main/preload.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/renderer/styles/app.css`

3. Files modified
- `src/shared/types.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/main/preload.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/application/AIService.ts`
- `src/renderer/App.tsx`
- `src/renderer/pages/DictionaryPage.tsx` (new)
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added new AI API method `lookupDictionary` via IPC (`ai:lookup-dictionary`).
- Implemented `AIService.lookupDictionary` with Gemini structured JSON schema and in-memory cache by lowercase word.
- Added dictionary response types:
  - `AIDictionaryLookupInput`
  - `AIDictionaryLookupResult`
  - `AIDictionaryLookupResponse`
- Added new renderer page `Tra t? di?n`:
  - Search free-form English word.
  - Show phonetic, part of speech, Vietnamese meaning, simple explanation, examples, collocations, synonyms, antonyms, notes.
  - Show related words already existing in local vocabulary library.
  - Added pronunciation button with voice selection using existing `ai.speakWord`.
- Added new sidebar navigation item and page route in App.

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User validates lookup UX and may request add-to-library shortcut from dictionary result.

## 2026-05-26 - Step 41
1. Current objective
- Improve dictionary/pronunciation responsiveness and explain AI API latency cause.

2. Files read
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/infrastructure/database/schema.ts`
- `src/infrastructure/database/sqlite.ts`
- `src/infrastructure/database/migrations/001_initial.sql`

3. Files modified
- `src/application/AIService.ts`
- `src/infrastructure/database/SQLiteRepository.ts`
- `src/infrastructure/database/schema.ts`
- `src/infrastructure/database/sqlite.ts`
- `src/infrastructure/database/migrations/001_initial.sql`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added persistent general AI cache table `ai_general_cache` for non-vocabulary-id flows.
- Added repository methods:
  - `getGeneralAICache(cacheKey)`
  - `setGeneralAICache(cacheKey, response)`
- Added migration guard to ensure `ai_general_cache` exists on existing DBs.
- Optimized AIService latency paths:
  - `lookupDictionary`: memory cache -> SQLite cache -> Gemini API fallback.
  - `speakWord`: memory cache -> SQLite cache -> Gemini TTS fallback.
- Cached keys:
  - dictionary: `dict:<word-lowercase>`
  - speech: `tts:<word|voice|lang>`

5. Errors and handling
- None.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User validates repeated dictionary/audio calls now return much faster after first request.

## 2026-05-26 - Step 42
1. Current objective
- Improve SRS review behavior (`again` immediate in-session repeat) and add configurable strict accuracy for `hard` rating.

2. Files read
- `src/application/ReviewService.ts`
- `src/renderer/pages/PracticePage.tsx`
- `src/main/SettingsStore.ts`
- `src/main/createAppServices.ts`
- `src/main/preload.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`

3. Files modified
- `src/application/ReviewService.ts`
- `src/renderer/pages/PracticePage.tsx`
- `src/main/SettingsStore.ts`
- `src/main/createAppServices.ts`
- `src/main/preload.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/shared/api.ts`
- `src/shared/ipc.ts`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/styles/app.css`
- `AGENT_CONTEXT.md`

4. Technical decisions
- SRS update in `ReviewService`:
  - `again` now sets `nextReviewAt` to `now + 10 minutes` (instead of next day only).
  - Added rating correctness strategy:
    - `again`: always incorrect.
    - `hard`: correct unless `strictAccuracy` is enabled.
    - `good/easy`: correct.
- Added settings option `strictAccuracy` persisted in settings file.
- Injected settings into `ReviewService` via provider in `createAppServices`.
- Practice page update:
  - For rating `again`, current word is moved to queue tail in the same session (immediate re-practice behavior).
  - Maintained due list refresh for dashboard counters while preventing due-queue clobber during an active session.
- Added Settings UI checkbox for strict accuracy and wired IPC/preload/API.

5. Errors and handling
- Minor patch conflicts in `PracticePage.tsx` due prior content drift; resolved by rewriting file with clean UTF-8 text and preserving existing features.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- User verifies:
  - `H?c l?i` card reappears later in the same session.
  - strict accuracy toggle changes how `Kh�` impacts Accuracy metric.

## 2026-05-26 - Step 43
1. Current objective
- Validate new SRS/strict-accuracy changes with production build.

2. Files read
- `vite.config.ts` (implicitly by build)

3. Files modified
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept implementation unchanged after passing typecheck/build.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM` (esbuild/vite process spawn restriction).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User validates new practice behavior and strict accuracy toggle in real usage.

## 2026-05-27 - Step 44
1. Current objective
- Pre-generate voice audio for all vocabulary and auto-generate voice for newly imported/added words.

2. Files read
- `src/application/AIService.ts`
- `src/main/createAppServices.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `src/infrastructure/ai/GeminiTtsAdapter.ts`

3. Files modified
- `src/shared/geminiVoices.ts` (new)
- `src/application/AIService.ts`
- `src/main/SpeechWarmupService.ts` (new)
- `src/main/createAppServices.ts`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added full Gemini TTS voice list (30 voices) in shared constant.
- Added `AIService.prewarmSpeechForWord()` and `getSupportedSpeechVoices()`.
- Added background warmup queue service (`SpeechWarmupService`):
  - warms all existing vocabulary in background on app start
  - auto-enqueues newly added/updated words
  - auto-triggers full warmup after import/backup restore and after saving API key
  - uses persistent audio cache, so repeated warmup skips cached items
- Updated Assistant/Practice/Dictionary voice selectors to use full 30-voice list.

5. Errors and handling
- Build failed in sandbox with `spawn EPERM` (vite/esbuild).
- Re-ran build with elevated permission; build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User can monitor first-time warmup speed/quota and request throttle/concurrency tuning if needed.

## 2026-05-27 - Step 45
1. Current objective
- Execute full pre-generation of TTS voices for all existing vocabulary in app database.

2. Files read
- `src/main/GeminiKeyConfig.ts`

3. Files modified
- `scripts/prewarm-tts-all.js` (new)
- `package.json`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added standalone warmup script `scripts/prewarm-tts-all.js` that:
  - reads all existing words from app DB
  - iterates all 30 Gemini voices
  - generates TTS audio and stores in `ai_general_cache` with cache wrapper version
  - skips already cached items (idempotent/resumable)
  - retries transient errors (429/500/timeouts) with exponential backoff
  - writes logs to `logs/tts-prewarm.log`
  - writes progress snapshots to `logs/tts-prewarm-progress.json`
- Added npm script: `npm run tts:prewarm-all`.
- Started background process (hidden PowerShell) to execute full warmup.

5. Errors and handling
- First `Start-Process` command failed due PowerShell quoting issue; reran with corrected argument list and process started successfully.

6. Test/lint/build run
- Background run initiated successfully.
- Start log confirms workload: 801 words x 30 voices = 24,030 tasks.

7. Next work
- Monitor progress/log files until completion; rerun script if interrupted (safe to resume due cache checks).

## 2026-05-27 - Step 46
1. Current objective
- Run full voice prewarm and verify completion status.

2. Files read
- `logs/tts-prewarm.log`
- `logs/tts-prewarm-progress.json`

3. Files modified
- `scripts/prewarm-tts-all.js`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added early-stop guard in warmup script when daily free-tier quota is exhausted (`GenerateRequestsPerDayPerModel-FreeTier`).
- Added `blockedByQuota` + `blockReason` to progress JSON.
- Kept script resumable/idempotent via cache-key existence checks.

5. Errors and handling
- Warmup cannot complete due Gemini free-tier daily TTS quota limit (429 RESOURCE_EXHAUSTED, model `gemini-3.1-flash-tts`, limit 10/day).
- Stopped lingering background node warmup processes to avoid endless retries.

6. Test/lint/build run
- `npm run tts:prewarm-all`: executed, stopped early by quota guard.
- `npm run typecheck`: pass.

7. Next work
- Continue prewarm on next quota window or upgrade billing/quota; rerun `npm run tts:prewarm-all` to resume.

## 2026-05-27 - Step 47
1. Current objective
- Fix pronunciation errors when Gemini TTS is quota-limited so app still speaks words.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `src/main/ipc/registerIpcHandlers.ts`
- `src/application/AIService.ts`

3. Files modified
- `src/renderer/utils/localSpeech.ts` (new)
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Added renderer-side fallback using Web Speech API (`speechSynthesis`) for pronunciation.
- Fallback is triggered only when Gemini TTS errors indicate quota/rate-limit/network constraints.
- Kept Gemini path unchanged when available; stop buttons now also stop local speech.
- Applied fallback to Assistant, Practice, and Dictionary pages for consistent UX.

5. Errors and handling
- TypeScript failed due malformed injected line literals in `AssistantPage.tsx` (`` `r`n `` text).
- Fixed malformed lines and re-ran typecheck successfully.
- Initially created fallback file in wrong root path; moved to `vocab-desktop-app/src/renderer/utils/`.

6. Test/lint/build run
- `npm run typecheck`: pass.

7. Next work
- Optional: polish UI copy to Vietnamese with full diacritics in newly added fallback messages.
- Optional: centralize audio helper logic to reduce duplicated code across pages.

## 2026-05-27 - Step 48
1. Current objective
- Validate final app build after pronunciation fallback changes.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`

3. Files modified
- `AGENT_CONTEXT.md`

4. Technical decisions
- Kept fallback implementation in renderer; no main-process API contract change.

5. Errors and handling
- `npm run build` failed in sandbox with `spawn EPERM`.
- Re-ran build with elevated permission; build succeeded.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- If desired, replace fallback status messages with fully accented Vietnamese and non-error UI style.

## 2026-05-27 - Step 49
1. Current objective
- Finalize quota fallback UX and verify compile/build after adjustments.

2. Files read
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`

3. Files modified
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- For fallback cases in Practice/Dictionary, suppress red error messages and continue playback silently via local speech.
- Keep fallback notice as chat message in Assistant page.

5. Errors and handling
- None after final adjustment.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- Optional: refactor duplicated audio helpers into a shared renderer utility module.

## 2026-05-27 - Step 50
1. Current objective
- Fix broken Vietnamese UI text rendering (mojibake) in renderer pages.

2. Files read
- `src/renderer/index.html`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`

3. Files modified
- `src/renderer/index.html`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Applied encoding recovery by converting mojibake text from Windows-1252 interpretation back to UTF-8 for affected files.
- Kept source files saved as UTF-8 and verified no remaining mojibake patterns in `src`.

5. Errors and handling
- Initial bulk conversion command did not persist as expected; reran with direct per-file conversion and confirmed results.
- `npm run build` hit sandbox `spawn EPERM`; reran with elevated permission and build passed.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- Optional: normalize Vietnamese diacritics in a few fallback-only ASCII messages (non-blocking).

## 2026-05-27 - Step 51
1. Current objective
- Resolve Vietnamese text corruption (mojibake) shown in UI pages.

2. Files read
- `src/renderer/index.html`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `src/renderer/utils/localSpeech.ts`

3. Files modified
- `src/renderer/index.html`
- `src/renderer/pages/AssistantPage.tsx`
- `src/renderer/pages/PracticePage.tsx`
- `src/renderer/pages/DictionaryPage.tsx`
- `src/renderer/utils/localSpeech.ts`
- `AGENT_CONTEXT.md`

4. Technical decisions
- Recovered corrupted Vietnamese strings by converting affected files from mojibake interpretation back to UTF-8 text.
- Preserved `meta charset="UTF-8"` and normalized newly added fallback messages to proper Vietnamese diacritics.
- Kept pronunciation fallback logic unchanged functionally.

5. Errors and handling
- Build in sandbox hit `spawn EPERM`; reran with elevated permission and succeeded.

6. Test/lint/build run
- `npm run typecheck`: pass.
- `npm run build`: pass (elevated run).

7. Next work
- User should restart dev app (`npm run dev`) to reload corrected source text from renderer bundle.

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { GoogleGenAI } = require("@google/genai");

const MODEL_CANDIDATES = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];
const LANGUAGE_CODE = "en-US";
const CACHE_VERSION = 2;
const REQUEST_DELAY_MS = 150;
const MAX_RETRIES = 6;
const RETRY_BASE_MS = 1200;
const PROGRESS_EVERY = 50;

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "tts-prewarm.log");
const PROGRESS_FILE = path.join(LOG_DIR, "tts-prewarm-progress.json");

const VOICES = [
  "Zephyr",
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Leda",
  "Orus",
  "Aoede",
  "Callirrhoe",
  "Autonoe",
  "Enceladus",
  "Iapetus",
  "Umbriel",
  "Algieba",
  "Despina",
  "Erinome",
  "Algenib",
  "Rasalgethi",
  "Laomedeia",
  "Achernar",
  "Alnilam",
  "Schedar",
  "Gacrux",
  "Pulcherrima",
  "Achird",
  "Zubenelgenubi",
  "Vindemiatrix",
  "Sadachbia",
  "Sadaltager",
  "Sulafat"
];

const main = async () => {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  const startedAt = new Date().toISOString();
  log(`\n=== TTS PREWARM START ${startedAt} ===`);

  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error("No Gemini API key found. Set GEMINI_API_KEY/GOOGLE_API_KEY or CODE_GEMINI_API_KEY.");
  }

  const dbPath = path.join(process.env.APPDATA, "vocab-desktop-app", "vocab-app.db");
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  ensureGeneralCacheTable(db);

  const words = db
    .prepare("SELECT DISTINCT TRIM(word) AS word FROM vocabulary_items WHERE TRIM(word) != '' ORDER BY LOWER(word)")
    .all()
    .map((row) => row.word)
    .filter(Boolean);

  const totalTasks = words.length * VOICES.length;
  const client = new GoogleGenAI({ apiKey });

  log(`DB: ${dbPath}`);
  log(`Words: ${words.length}, voices: ${VOICES.length}, total tasks: ${totalTasks}`);

  let completed = 0;
  let generated = 0;
  let cached = 0;
  let failed = 0;
  let blockedByQuota = false;
  let blockReason = "";

  for (const word of words) {
    if (blockedByQuota) {
      break;
    }
    for (const voiceName of VOICES) {
      if (blockedByQuota) {
        break;
      }
      const cacheKey = buildCacheKey(word, voiceName, LANGUAGE_CODE);
      completed += 1;

      if (isCached(db, cacheKey)) {
        cached += 1;
        if (completed % PROGRESS_EVERY === 0) {
          writeProgress({
            startedAt,
            dbPath,
            words: words.length,
            voices: VOICES.length,
            totalTasks,
            completed,
            generated,
            cached,
            failed,
            currentWord: word,
            currentVoice: voiceName
          });
        }
        continue;
      }

      try {
        const result = await synthesizeWithRetry(client, word, voiceName, LANGUAGE_CODE);
        upsertCache(db, cacheKey, {
          audioBase64: result.audioBase64,
          mimeType: result.mimeType,
          model: result.model,
          voiceName: result.voiceName,
          cached: false
        });
        generated += 1;
      } catch (error) {
        failed += 1;
        log(`[FAILED] ${word} | ${voiceName} | ${error instanceof Error ? error.message : String(error)}`);
        if (isDailyQuotaExceeded(error)) {
          blockedByQuota = true;
          blockReason = error instanceof Error ? error.message : String(error);
          log(`[STOP] Daily quota exhausted. Stop warmup early and continue next day.`);
        }
      }

      if (completed % PROGRESS_EVERY === 0) {
        writeProgress({
          startedAt,
          dbPath,
          words: words.length,
          voices: VOICES.length,
          totalTasks,
          completed,
          generated,
          cached,
          failed,
          currentWord: word,
          currentVoice: voiceName
        });
      }

      await sleep(REQUEST_DELAY_MS);
    }
  }

  writeProgress({
    startedAt,
    finishedAt: new Date().toISOString(),
    dbPath,
    words: words.length,
    voices: VOICES.length,
    totalTasks,
    completed,
    generated,
    cached,
    failed,
    blockedByQuota,
    blockReason: blockedByQuota ? truncate(blockReason, 500) : "",
    done: true
  });

  db.close();
  log(
    `DONE total=${totalTasks} completed=${completed} generated=${generated} cached=${cached} failed=${failed} blockedByQuota=${blockedByQuota}`
  );
};

const resolveApiKey = () => {
  const fromEnv = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim() || "";
  if (fromEnv) {
    return fromEnv;
  }

  const configFile = path.join(process.cwd(), "src", "main", "GeminiKeyConfig.ts");
  if (!fs.existsSync(configFile)) {
    return "";
  }

  const raw = fs.readFileSync(configFile, "utf8");
  const match = raw.match(/CODE_GEMINI_API_KEY\s*=\s*"([^"]*)"/);
  return match?.[1]?.trim() || "";
};

const ensureGeneralCacheTable = (db) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_general_cache (
      cache_key TEXT PRIMARY KEY,
      response_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
};

const buildCacheKey = (word, voiceName, languageCode) =>
  `tts:${word.toLowerCase()}|${voiceName.toLowerCase()}|${languageCode.toLowerCase()}`;

const isCached = (db, cacheKey) => {
  const row = db.prepare("SELECT 1 AS ok FROM ai_general_cache WHERE cache_key = ? LIMIT 1").get(cacheKey);
  return Boolean(row?.ok);
};

const upsertCache = (db, cacheKey, payload) => {
  const wrapped = JSON.stringify({
    version: CACHE_VERSION,
    payload
  });
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO ai_general_cache (cache_key, response_json, created_at)
     VALUES (?, ?, ?)
     ON CONFLICT(cache_key)
     DO UPDATE SET response_json = excluded.response_json, created_at = excluded.created_at`
  ).run(cacheKey, wrapped, now);
};

const synthesizeWithRetry = async (client, word, voiceName, languageCode) => {
  let attempt = 0;
  let lastError = null;

  while (attempt < MAX_RETRIES) {
    try {
      return await synthesize(client, word, voiceName, languageCode);
    } catch (error) {
      lastError = error;
      attempt += 1;

      if (!isRetryable(error) || attempt >= MAX_RETRIES) {
        throw error;
      }

      const backoff = RETRY_BASE_MS * 2 ** (attempt - 1) + Math.floor(Math.random() * 400);
      log(
        `[RETRY ${attempt}/${MAX_RETRIES}] ${word} | ${voiceName} | wait=${backoff}ms | ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      await sleep(backoff);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Unknown TTS error.");
};

const synthesize = async (client, word, voiceName, languageCode) => {
  let lastError = null;

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: [{ parts: [{ text: word }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName }
            },
            languageCode
          }
        }
      });

      const audio = extractAudioData(response);
      return {
        audioBase64: audio.audioBase64,
        mimeType: audio.mimeType,
        model,
        voiceName
      };
    } catch (error) {
      lastError = error;
      if (isModelUnavailableError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("No Gemini TTS model available.");
};

const extractAudioData = (response) => {
  const parts = response?.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    const data = part?.inlineData?.data;
    if (typeof data === "string" && data.trim()) {
      return {
        audioBase64: data,
        mimeType: part?.inlineData?.mimeType?.trim() || "audio/pcm;rate=24000"
      };
    }
  }
  throw new Error("Gemini TTS did not return audio data.");
};

const isModelUnavailableError = (error) => {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return msg.includes("not found") || msg.includes("not supported for generatecontent");
};

const isRetryable = (error) => {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("500") ||
    msg.includes("503") ||
    msg.includes("timeout") ||
    msg.includes("temporar")
  );
};

const isDailyQuotaExceeded = (error) => {
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    msg.includes("generaterequestsperdayperprojectpermodel-freetier") ||
    (msg.includes("quota exceeded") && msg.includes("per day"))
  );
};

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const writeProgress = (payload) => {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(payload, null, 2), "utf8");
  log(
    `progress completed=${payload.completed}/${payload.totalTasks} generated=${payload.generated} cached=${payload.cached} failed=${payload.failed}`
  );
};

const truncate = (value, max) => {
  if (!value || value.length <= max) {
    return value || "";
  }
  return `${value.slice(0, max)}...`;
};

const log = (line) => {
  fs.appendFileSync(LOG_FILE, `[${new Date().toISOString()}] ${line}\n`, "utf8");
};

main().catch((error) => {
  log(`FATAL ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});

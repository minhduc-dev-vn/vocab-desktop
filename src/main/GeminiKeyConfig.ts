// Put your Gemini API key here if you want to configure it once in code.
// This key is read only in Electron main process.
// Keep this file private and do not commit real key to public repositories.
export const CODE_GEMINI_API_KEY = "";

export const getDefaultGeminiApiKey = (): string => {
  const gemini = process.env.GEMINI_API_KEY?.trim() || "";
  if (gemini) {
    return gemini;
  }

  const google = process.env.GOOGLE_API_KEY?.trim() || "";
  if (google) {
    return google;
  }

  return CODE_GEMINI_API_KEY.trim();
};

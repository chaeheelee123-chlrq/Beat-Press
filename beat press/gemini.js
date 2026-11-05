const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";

export function geminiKey() {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
}

export function geminiConfigured() {
  return geminiKey().length > 0;
}

export async function geminiGenerate(prompt, { model = process.env.GEMINI_MODEL || "gemini-2.5-flash" } = {}) {
  const key = geminiKey();
  if (!key) {
    throw new Error("Gemini API key is not configured");
  }
  const response = await fetch(`${endpoint}/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": key
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }]
    })
  });
  if (!response.ok) {
    throw new Error(`Gemini request failed (${response.status})`);
  }
  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("") || "";
}

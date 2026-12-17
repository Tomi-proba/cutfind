// Minimal Gemini REST client (no dependencies, Node 18+).
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
export const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite";
export const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function call(model, parts, generationConfig = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new HttpError(500, "GEMINI_API_KEY is not set on the server");
  const r = await fetch(`${BASE}/${model}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(r.status === 429 ? 429 : 502, j?.error?.message || `Gemini error ${r.status}`);
  return j?.candidates?.[0]?.content?.parts || [];
}

const img = (data) => ({ inline_data: { mime_type: "image/jpeg", data } });

export async function askText(prompt, images = []) {
  const parts = await call(TEXT_MODEL, [{ text: prompt }, ...images.map(img)]);
  return parts.map((p) => p.text || "").join("").trim();
}

export async function askJson(prompt, images = []) {
  const parts = await call(TEXT_MODEL, [{ text: prompt }, ...images.map(img)], { responseMimeType: "application/json" });
  const t = parts.map((p) => p.text || "").join("");
  try { return JSON.parse(t); } catch {
    const m = t.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new HttpError(502, "AI reply wasn't valid JSON");
  }
}

export async function editImage(prompt, image) {
  const images = Array.isArray(image) ? image : [image];
  const parts = await call(IMAGE_MODEL, [{ text: prompt }, ...images.map(img)], { responseModalities: ["TEXT", "IMAGE"] });
  const out = parts.find((p) => p.inlineData || p.inline_data);
  if (!out) throw new HttpError(502, "The image model didn't return a picture. Try again.");
  const d = out.inlineData || out.inline_data;
  return `data:${d.mimeType || d.mime_type || "image/png"};base64,${d.data}`;
}

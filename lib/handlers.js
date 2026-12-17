// All prompts live on the server, so the page can't be used as an open Gemini proxy.
import { askJson, askText, editImage, HttpError } from "./gemini.js";

const MAX_IMG = 4_000_000; // ~3 MB of JPEG as base64
const str = (v, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const image = (v) => {
  if (typeof v !== "string" || !v || v.length > MAX_IMG || !/^[A-Za-z0-9+/=]+$/.test(v)) throw new HttpError(400, "Bad or too large image");
  return v;
};
const list = (v, max = 40) => (Array.isArray(v) ? v.slice(0, max).map((x) => str(x, 80)).filter(Boolean) : []);
const vibeList = (v) => (Array.isArray(v) ? v.slice(0, 20).map((x) => `${str(x?.[0], 20)} (${str(x?.[1], 40)})`).join(", ") : "");
const SAFE = "Do not comment on attractiveness, age, weight, skin or ethnicity.";

export async function analyze(body) {
  const styles = list(body.styles);
  return askJson(`You are an experienced hairstylist doing a full consultation from one selfie. Fill in EVERY field from what you see; for things a photo can't show (wanted length, effort), give your best recommendation for this person. Reply with ONLY a JSON object:
{"face":"oval|round|square|long|heart|diamond","type":"s|w|c|k" (straight, wavy, curly, coily),"thick":"fine|medium|thick","hl":"full|slight|rec" (hairline: full, slightly receding, receding/thinning),"beard":"none|stubble|full","gl":"none|round|square|rect|aviator|browline|cateye","fr":"thin|thick","dir":"m|f|a" (which hairstyle catalogue fits how they present now: masculine, feminine, or both),"vibes":[1-3 ids from: ${vibeList(body.vibes)}] (judge from the clothes and overall look visible),"len":"s|m|l" (length you'd recommend),"up":"1|2|3" (styling effort that suits them: minimal, a few minutes, daily styling),"picks":[3-5 exact names from this list, best first: ${styles.join("; ")}],"pickWhy":{"<name>":"one short sentence why it suits THIS person, referencing what you see"},"notes":"two short friendly sentences on what you see that matters for their haircut"}
Never answer "unsure": always commit to the closest option. ${SAFE}`, [image(body.image)]);
}

export async function outfit(body) {
  const imgs = (Array.isArray(body.images) ? body.images : []).slice(0, 3).map(image);
  if (!imgs.length) throw new HttpError(400, "No outfit photos");
  return askJson(`You are a stylist. Look at these outfit photos and say which style categories they fit. Allowed ids: ${vibeList(body.vibes)}. Reply with ONLY JSON: {"vibes":["id",...] (1-3 ids),"summary":"one short sentence describing their style"}`, imgs);
}

export async function stylist(body) {
  const imgs = (Array.isArray(body.images) ? body.images : []).slice(0, 4).map(image);
  const profile = JSON.stringify(body.profile ?? {}).slice(0, 1500);
  const text = await askText(`You are a friendly, honest hairstylist. A client's profile: ${profile}. Our matcher ranked these cuts: ${list(body.top, 5).join(", ")}. ${imgs.length ? "Their selfie and/or outfit photos are attached." : ""}
Write a personal consultation in plain text, no markdown symbols, under 230 words, with these short labelled parts on their own lines: Top pick, How to style it each morning, How it works with your glasses and clothes, What to avoid, Plan B. Be specific (lengths in cm, products). ${SAFE}`, imgs);
  return { text };
}

export async function tryon(body) {
  const style = str(body.style, 60), ask = str(body.ask, 400);
  if (!style) throw new HttpError(400, "No style given");
  const out = await editImage(`Edit this photo: change ONLY the person's hairstyle to a "${style}" — ${ask}
Keep everything else exactly the same: the same person and face, identity, expression, eyes, glasses, skin, facial hair, clothing, lighting, camera angle and background. Keep their natural hair colour. The new haircut must look like a real, professionally cut haircut on this exact person. Photorealistic, same resolution and framing.`, image(body.image));
  return { image: out };
}

export async function hair3d(body) {
  const cuts = list(body.cuts, 20);
  const sides = (Array.isArray(body.sides) ? body.sides : []).slice(0, 2).map(image);
  const shape = str(body.shape, 12), L = Number(body.L) || 0, J = Number(body.J) || 0;
  return askJson(`You are an experienced hairstylist. From this selfie, and knowing the face scan measured a ${shape} face (length/width ${L.toFixed(2)}, jaw/cheek ${J.toFixed(2)}), reply with ONLY JSON:
{"hairHex":"#rrggbb natural dry hair colour","type":"s|w|c|k" (straight, wavy, curly, coily),"hl":"full|slight|rec" (hairline),"gl":"none|thick|thin|round" (glasses: thick rectangular/bold, thin wire, round),"picks":[3-4 names from: ${cuts.join("; ")}, best first],"pickWhy":{"<name>":"one short sentence why it suits this person"},"notes":"two short friendly sentences about their hair that matter for the cut"}
Always commit to an option.${sides.length ? " The extra images show the sides of the same head." : ""} ${SAFE}`, [image(body.image), ...sides]);
}

// The user's own scan photo (any angle) -> the same photo with only the hair changed. The 3D render is a shape guide.
export async function photoreal(body) {
  const style = str(body.style, 60), ask = str(body.ask, 400), angle = str(body.angle, 40);
  if (!style) throw new HttpError(400, "No style given");
  const photo = image(body.photo), guide = body.guide ? image(body.guide) : null;
  const out = await editImage(`Edit image 1, a real photo of a person${angle ? ` (${angle.toLowerCase()} view of the head)` : ""}: change ONLY their hairstyle to a "${style}" — ${ask}
${guide ? "Image 2 is a rough 3D guide of the same cut seen from the same angle: use it only for the haircut's shape, length, parting, fringe and fade, never for its look or colours.\n" : ""}Keep everything else in image 1 exactly the same: same person, face, identity, expression, skin, ears, facial hair, glasses, clothing, lighting, camera angle, framing, background and resolution. Keep their natural hair colour. The new hair must look like a real, freshly cut haircut on this exact person: real strands, natural texture, correct shadows where it meets the skin. Photorealistic, no text.`, guide ? [photo, guide] : [photo]);
  return { image: out };
}

export const handlers = { analyze, outfit, stylist, tryon, hair3d, photoreal };

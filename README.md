# Cut Finder

Upload a selfie → AI reads your face shape, hair, hairline, glasses and clothing style, fills in every answer, ranks 24 haircuts, and edits the top cut onto your real photo.

## Run it locally (2 minutes)

1. Install Node.js 18 or newer.
2. Get a free Gemini API key: https://aistudio.google.com/apikey
3. In this folder, copy `.env.example` to `.env` and paste your key after `GEMINI_API_KEY=`.
4. Run `npm start` and open http://localhost:3000

No `npm install` needed, there are no dependencies.

## Put it online (Vercel, free)

1. Push this folder to a GitHub repo.
2. On vercel.com: Add New → Project → import the repo (no build settings needed).
3. Settings → Environment Variables → add `GEMINI_API_KEY`.
4. Deploy. `public/` is served as the site and `api/*.js` become the endpoints.

## How it's built

- `public/3d/` — Cut Finder 3D (open at /3d/): selfie → on-device face scan (MediaPipe Face Mesh, 468 points) → your face on a rotatable 3D head, measured face shape, ranked cuts, crown-swirl and cowlick marking, and **Import 3D scan**: a full head scan (GLB, OBJ or zipped OBJ) from KIRI Engine or Polycam is auto-aligned (face found by rendering it from many angles), the scalp is estimated under the scanned hair, and the cut is fitted to the real head. Hair reading goes through `api/hair3d` (Gemini).
- `public/index.html` — the whole front end (form, scoring, results, try-on panel).
- `api/analyze` — selfie → face/hair/glasses/style + AI picks (Gemini text model, JSON mode).
- `api/tryon` — selfie + chosen cut → edited photo (Gemini image model, "Nano Banana").
- `api/hair3d` — selfie + measured face → hair colour/type/glasses + picks for the 3D page.
- `api/outfit`, `api/stylist` — outfit photos → style; personal write-up.
- `lib/handlers.js` — all prompts live here, server-side.
- `lib/gemini.js` — tiny REST client. Models are set by `GEMINI_TEXT_MODEL` / `GEMINI_IMAGE_MODEL`.

## Costs and limits

Each try-on is one image-model call (a few cents at most). Nothing is stored. There's no login or rate limiting yet, so if you share the public link, anyone can spend your API quota: add a limit before sharing widely.

## Ideas for next steps

- Show 3 try-ons side by side (top 3 cuts) instead of one.
- Hair colour try-on.
- "Barber card" image to save and show at the barber.
- Per-user rate limit (e.g. Upstash or Vercel KV).

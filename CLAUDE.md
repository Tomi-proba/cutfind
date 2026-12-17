# Cut Finder — notes for Claude Code

- Plain Node 18+ ESM, zero dependencies. `npm start` runs `server.js` (serves `public/` + `/api/*`) on port 3000.
- Deployed on Vercel: `public/` is static, `api/*.js` are serverless functions that call `lib/route.js` → `lib/handlers.js`.
- Gemini REST via `lib/gemini.js`; key in `GEMINI_API_KEY` (.env locally, Vercel env in prod). Model ids are env-overridable.
- Keep all prompts server-side in `lib/handlers.js`; the client only sends images + style names.
- Front end is one file, `public/index.html`: catalog `S` (24 cuts), `score()` rule engine, `analyze()` auto-runs on selfie upload, `preview()` calls `/api/tryon` for the top pick.
- Never render AI text as HTML (use textContent).
- `public/3d/` = Cut Finder 3D. MediaPipe legacy face_mesh (patched: `.data`/`.binarypb` are embedded in `mp/mp_assets.js` as base64 and fed via `window.__MPFILES`, because the Claude artifact host won't serve those extensions). Face mesh → local frame from landmarks 234/454/10/152 → textured mesh seated on a deformed sphere head; eye/mouth holes filled with fans. Hair = offset sphere shell (`hairAt`). AI: Claude `sample` inside the artifact, `/api/hair3d` (Gemini) when hosted.


## Status (Dec 2026)
- 3D hair: `makeHair()` in `public/3d/index.html` = base layer + 40 instanced shells (ShaderMaterial `HAIR_VS`/`HAIR_FS`), procedural strand texture `STRAND` sampled tri-planar at the scalp point, Kajiya-Kay highlights, per-vertex growth dir from `growthField()` (crown swirl, part, slick/quiff flows, cowlick). `hairAt()` still defines coverage (mask), thickness and fade per cut.
- Live 3D scan: `liveScan()` (getUserMedia + FaceMesh per frame, yaw from nose vs cheeks) captures front + two ~30° side views; `buildScan(views)` fuses side depth and stitches a cylindrical texture atlas (`faceAtlas`). Single selfie still uses `runScan()` → `buildScan([view])`.
- See it on me: `#meBtn` sends each REAL scan photo (front, sides, back from the live scan; `scan.shots`) to `/api/photoreal` with a 3D render from the same angle as a shape guide; Gemini edits only the hair on the real photo. User wants to see the cut on themselves, not on the 3D avatar. Hidden on the Claude artifact host (no server).
- Next: true 360° skull/hair reconstruction (server-side photogrammetry or splats from a video), native Android app (ARCore Augmented Faces), hair cards/strand meshes for long styles.
- Not deployed yet: connect this repo to Vercel and set GEMINI_API_KEY.

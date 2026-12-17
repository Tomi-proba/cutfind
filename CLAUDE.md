# Cut Finder — notes for Claude Code

- Plain Node 18+ ESM, zero dependencies. `npm start` runs `server.js` (serves `public/` + `/api/*`) on port 3000.
- Deployed on Vercel: `public/` is static, `api/*.js` are serverless functions that call `lib/route.js` → `lib/handlers.js`.
- Gemini REST via `lib/gemini.js`; key in `GEMINI_API_KEY` (.env locally, Vercel env in prod). Model ids are env-overridable.
- Keep all prompts server-side in `lib/handlers.js`; the client only sends images + style names.
- Front end is one file, `public/index.html`: catalog `S` (24 cuts), `score()` rule engine, `analyze()` auto-runs on selfie upload, `preview()` calls `/api/tryon` for the top pick.
- Never render AI text as HTML (use textContent).
- `public/3d/` = Cut Finder 3D. MediaPipe legacy face_mesh (patched: `.data`/`.binarypb` are embedded in `mp/mp_assets.js` as base64 and fed via `window.__MPFILES`, because the Claude artifact host won't serve those extensions). Face mesh → local frame from landmarks 234/454/10/152 → textured mesh seated on a deformed sphere head; eye/mouth holes filled with fans. Hair = offset sphere shell (`hairAt`). AI: Claude `sample` inside the artifact, `/api/hair3d` (Gemini) when hosted.
- Next steps: 360° video head scan (server-side reconstruction), native Android app (ARCore Augmented Faces), real 3D hair meshes.

## Status (Dec 2026) and next step
- Built in a Claude chat: photo try-on app (Gemini edit), Cut Finder 3D with selfie face scan + full head-scan import (KIRI Engine GLB/OBJ), crown/cowlick marking.
- User feedback: the 3D hair looks like "Wii" — needs to look realistic.
- NEXT: (1) replace the single offset-shell hair in `public/3d/index.html` (`hairAt` + hair mesh in `build()`/`buildHeadScan()`) with shell-fur / strand rendering: ~32 alpha-tested shells with strand noise texture + Kajiya-Kay style anisotropic highlights, direction following growth (crown swirl, fringe forward); (2) add a "Make it photoreal" button: capture the current 3D view and send it with the selfie to `/api/tryon`-style Gemini image edit, keep the same angle.
- Not deployed yet: connect this repo to Vercel and set GEMINI_API_KEY.

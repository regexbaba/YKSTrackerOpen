# Changes

## 2026-12-14 — Security hardening + profile settings

- Settings > Profile: change username and profile photo (email and Google accounts). Stored in Supabase Auth metadata (`username`, `avatar`); photos cropped to 256×256 WebP in the browser and uploaded to the `avatars` storage bucket at `<uid>/avatar`.
- Sidebar shows the chosen username and photo (falls back to Google name/photo, then email prefix).
- Security: Netlify headers (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy); inline theme script moved to `public/theme.js` so CSP needs no `unsafe-inline` scripts; avatar URLs restricted to https.
- Security: `schema.sql` adds a ~1 MB size cap on `study.data` and owner-only storage policies for avatars.
- Robustness: corrupted guest data in localStorage no longer crashes the app.
- Performance: long-term immutable caching for hashed `/assets/*`, `no-cache` for `sw.js`.
- Tests: `tests/profile.cjs` (profile flow + CSP violation check).

## 2026-12-14 — MEB past-questions book + dark default

- Checked the MEB OGM book "Çıkmış Sorular - TYT - 2018-2026" (MEBİ video solutions) against `topics.json`: it contains the same ÖSYM TYT questions already counted (Türkçe 40/40 every year, Math 360/360), so it is NOT added to counts (would double-count). Starred questions are "instead of Religion" alternatives; the book has no Religion section.
- Book added to Sources with that note, and linked from TYT topic details (except Din Kültürü) as a practice resource.
- Dark theme is now the default; a saved light choice is respected.

## 2026-12-14 — Cloud AI tutor (reads figures)

- New default engine for signed-in users: Gemini via Netlify Edge Function `/api/tutor` (`netlify/edge-functions/tutor.ts`). Photos are downscaled and sent with the question, so geometry figures, graphs and tables are read. Key stays server-side (`GEMINI_API_KEY`).
- Per-user daily limit: Supabase `use_ai_quota()` (40 calls/day = 20 questions incl. checks); also validates the session. Input size/type validation before any quota is spent.
- Model fallback: `gemini-3.8-flash` → `gemini-3.6-flash` on quota/busy; then the on-device Qwen model (CPU if no WebGPU), with OCR for photos.
- Second check: a separate lite model independently re-solves and flags a different result; on-device mode runs a short self-check.
- UI: photo preview, remaining calls, privacy note about the Gemini free tier.
- Tests: `tests/tutor-edge.mjs`, `tests/tutor.cjs`.

## Next Planned Milestone

- Add `GEMINI_API_KEY` in Netlify env and re-run `supabase/schema.sql` (creates `ai_usage` + `use_ai_quota`).
- Run the updated `supabase/schema.sql` in the Supabase SQL Editor (creates the `avatars` bucket).

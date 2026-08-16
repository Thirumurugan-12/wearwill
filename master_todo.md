# WearWell — Master Build TODO

## Current decisions

- [x] Build a browser-based responsive web app, not a native app.
- [x] Use the combined **Skin AI + Apparel VTO** track.
- [x] Scope to a polished guided demo, with curated retail data.
- [x] Use **FastAPI (Python)** as the backend; the Next.js app is frontend-only.
- [x] Obtain YouCam API access and test both selected endpoints with live end-to-end requests.

## Phase 0 — Access and project setup

- [ ] Register for the Devpost hackathon and redeem the 1,000 YouCam API units.
- [x] Create a YouCam API key in the API Console.
- [x] Confirm Skin AI and Apparel VTO are enabled for the account and record endpoint/task settings from the official docs.
- [x] Initialize the Next.js frontend with TypeScript, ESLint, and App Router. (Custom CSS is used for speed instead of Tailwind.)
- [x] Initialize the FastAPI backend with Python, `uvicorn`, `httpx`, Pydantic settings, and CORS middleware.
- [x] Create an `.env.example`; put `YOUCAM_API_KEY` only in the backend `.env` created from it.
- [x] Add backend `.env` and frontend `.env.local` to `.gitignore`.
- [x] Add a README with separate frontend/backend setup, environment variables, and demo instructions.

## Phase 1 — UI shell

- [x] Set visual direction: Astryx-inspired dark product UI—near-black canvas, warm off-white type, electric-blue accents, rounded controls, and layered dark surfaces.
- [x] Build landing page with value proposition and “Find my look” CTA.
- [x] Build a step indicator: Selfie → Occasion → Looks → Try-on → Saved look.
- [x] Create responsive page layout, loading/error states, and footer privacy note. (Inline status feedback is used instead of toast notifications.)
- [x] Test at desktop Chrome width and 390 px mobile width.

## Phase 2 — Selfie and Skin AI

- [x] Build selfie uploader with photo guidance, type/size validation, preview, replacement, and consent checkbox.
- [x] Add FastAPI `POST /api/skin-analysis` route.
- [x] Implement YouCam File API upload flow.
- [x] Implement Skin AI task creation and bounded status polling.
- [x] Normalize only necessary visual-context signals for recommendation use.
- [x] Create a clear Skin Snapshot UI with non-medical language and a “continue to styling” CTA.
- [ ] Test happy path, unsupported image, no-face/low-quality image, API error, and timeout. (Live happy path and unsupported file are covered. One valid no-face/too-small-face error was confirmed; timeout still needs a deliberately delayed test.)

## Phase 3 — Style profile and recommendations

- [x] Build occasion, style, coverage, and comfort-preference controls.
- [ ] Add 20–30 licensed or self-created catalog images and metadata. (Three original catalog assets are in place for the MVP; expand after core testing.)
- [x] Implement deterministic ranking logic in `lib/recommendations.ts`.
- [x] Show three recommendation cards, price, tags, and explainable reason chips.
- [x] Add a “Why these looks?” explanation sheet.

## Phase 4 — Apparel VTO

- [x] Verify exact YouCam Apparel VTO input requirements and garment-image constraints.
- [x] Add FastAPI `POST /api/virtual-try-on` route.
- [x] Implement Apparel VTO task creation, status polling, and cancellation/timeout handling.
- [x] Build selected-garment view and VTO loading/result UI.
- [x] Add retry and “try another look” behaviour.
- [ ] Validate API results using diverse, consented test selfies and permitted garment images. (One original, consent-free test pair completed successfully; diversify before submission.)

## Phase 5 — Outcome and polish

- [x] Build Saved Look screen with mock add-to-bag action.
- [x] Add outcome copy: confident selection for users; conversion/return-rate hypothesis for retailers.
- [ ] Add optional aggregate mock retailer-insights panel only if core flow is complete.
- [x] Run accessibility pass: keyboard use, labels, contrast, focus, alt text.
- [x] Run security pass: no secret in browser bundle, source map, screenshots, logs, or repository.
- [x] Confirm FastAPI CORS permits only local/frontend deployment origins.

## Phase 6 — Submission package

- [ ] Deploy the Next.js frontend (Vercel) and FastAPI backend (Render, Railway, or Fly.io); configure the frontend API base URL and backend CORS origins. (Render deployment configuration is included; external account authorization is still required.)
- [ ] Confirm the deployed demo works in an incognito browser.
- [x] Write Devpost description: problem, audience, solution, YouCam APIs, technical architecture, impact, and next steps.
- [ ] Capture 4–6 product screenshots.
- [ ] Record a 1–3 minute end-to-end demo video.
- [ ] Ensure video explains the specific YouCam APIs and shows the app actually running.
- [ ] Verify repository is public with license or privately shared with the required judging address.
- [ ] Submit before **Aug 17, 2026, 11:45 a.m. EDT**.

## Definition of done

- A new user can go from selfie upload to Skin Snapshot to three personalized looks to at least one live VTO result.
- The entire core journey works without manual intervention.
- The code repository contains reproducible setup instructions and no secrets.
- The submission video clearly demonstrates a complete consumer/retail product—not separate API calls.

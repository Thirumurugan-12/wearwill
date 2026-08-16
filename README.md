# WearWell

WearWell is a responsive web prototype for the YouCam Skin AI + Apparel Virtual Try-On Hackathon. It helps a shopper choose an outfit they feel confident wearing by bringing a considerate skin snapshot, style preferences, explainable recommendations, and virtual try-on into one journey.

## Stack

- **Frontend:** Next.js 15, React 19, TypeScript, CSS
- **Backend:** Python 3.12, FastAPI, Uvicorn, HTTPX
- **Integration:** YouCam API; credentials and API calls remain server-side

## Run locally

Open two terminals.

```bash
# Terminal 1 — backend
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp ../.env.example .env
.venv/bin/uvicorn app.main:app --reload --port 8000
```

```bash
# Terminal 2 — frontend
cd frontend
npm install
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 npm run dev
```

Visit `http://localhost:3000`.

## Environment variables

Set these in `backend/.env`—never in a browser-accessible or `NEXT_PUBLIC_*` variable.

```dotenv
YOUCAM_API_KEY=your_youcam_api_key
DEMO_MODE=true
FRONTEND_ORIGINS=http://localhost:3000
```

The project starts in demo mode so the UI can be built and tested before credentials are added. Set `DEMO_MODE=false` after adding a valid YouCam key. The live Skin AI workflow is implemented; it creates an upload URL, uploads the file, starts the async Skin Analysis task, and polls it to completion.

## Current status

The frontend guided flow, FastAPI health endpoint, CORS policy, deterministic catalog ranking, and live YouCam Skin AI + Apparel VTO upload/task/polling workflows are working. Both live paths were validated with original synthetic test imagery and the configured local API key.

## API endpoints

- `POST /api/skin-analysis` — accepts a face-forward selfie as `photo`.
- `POST /api/virtual-try-on` — accepts an upper-body source image as `selfie`, a garment image as `garment`, and `garment_category` (`upper_body` or `full_body`).
- `GET /health` — service check.

Both AI endpoints send images directly to YouCam through the documented asynchronous upload/task/polling workflow. WearWell itself does not persist uploaded images in a database.

## Demo assets

`frontend/public/demo/` holds original synthetic test imagery generated for this prototype: a close selfie, a VTO source photo, and three catalog garment references. These are suitable for demonstrating the app without processing a real person's image.

## Deploy

The repository includes `backend/Dockerfile` and `render.yaml` for the FastAPI service. Deploy the backend to Render, set `YOUCAM_API_KEY` and `FRONTEND_ORIGINS` in its dashboard, then deploy `frontend/` to Vercel with:

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://your-backend.example.com
```

Finally, change the backend `FRONTEND_ORIGINS` to the exact deployed Vercel origin. Never set the YouCam key in Vercel or in a `NEXT_PUBLIC_*` variable.

### GitHub Pages frontend

The `.github/workflows/deploy-pages.yml` workflow publishes `frontend/` to GitHub Pages on each push to `main`. GitHub Pages cannot run FastAPI, so configure the hosted backend URL as the **repository variable** `WEARWELL_API_BASE_URL` (not a secret), then set the same Pages URL in the backend's `FRONTEND_ORIGINS`. Keep `YOUCAM_API_KEY` and `YOUCAM_SECRET_KEY` in GitHub Secrets only for future backend deployment workflows—never expose them as frontend build variables.

### Docker Compose deployment

For a complete single-domain deployment, use Docker Compose on a VPS or other Docker host. Nginx serves the static frontend and proxies `/api/*` to FastAPI, so the browser never calls `localhost` and the YouCam key remains in the API container.

```bash
docker compose up --build -d
```

The website is then available at `http://<server>:8080`. Set `WEARWELL_PORT` to change the public port, and create `backend/.env` from `.env.example` with the real `YOUCAM_API_KEY`. GitHub Pages may remain as a visual preview, but it cannot host the API container.

### Firebase Hosting + Cloud Run

Firebase Hosting serves the exported frontend and forwards `/api/**` to the FastAPI container on Cloud Run. This provides one public domain and keeps `YOUCAM_API_KEY` entirely server-side. It requires a Firebase project on the Blaze plan because Cloud Run is used.

1. Install and authenticate the Firebase and Google Cloud CLIs, then replace `YOUR_FIREBASE_PROJECT_ID` in `.firebaserc.example` and save it as `.firebaserc`.
2. Enable Cloud Run and Cloud Build for that project, create a Secret Manager secret containing the YouCam API key, and deploy the backend:

```bash
gcloud config set project YOUR_FIREBASE_PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
gcloud secrets create youcam-api-key --replication-policy=automatic
# Paste the key when prompted; do not put it in a command or frontend variable.
gcloud secrets versions add youcam-api-key --data-file=-
gcloud run deploy wearwell-api --source backend --region asia-south1 --allow-unauthenticated \
  --set-secrets YOUCAM_API_KEY=youcam-api-key:latest \
  --set-env-vars DEMO_MODE=false,FRONTEND_ORIGINS=https://YOUR_FIREBASE_PROJECT_ID.web.app,https://YOUR_FIREBASE_PROJECT_ID.firebaseapp.com
```

3. Build the static frontend to use the same-origin Firebase rewrite, then deploy Hosting:

```bash
npm --prefix frontend ci
NEXT_STATIC_EXPORT=true NEXT_PUBLIC_SAME_ORIGIN_API=true npm --prefix frontend run build
firebase deploy --only hosting
```

`firebase.json` routes `/api/**` to the `wearwell-api` Cloud Run service in `asia-south1`. The public result is `https://YOUR_FIREBASE_PROJECT_ID.web.app`; no API URL or YouCam credential is compiled into the browser bundle.

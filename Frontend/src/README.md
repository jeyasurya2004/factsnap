# FactSnap-V Frontend (React + Vite)

A cinematic black/red UI for the FactSnap-V Python backend.

## Tech
- React (Vite + TypeScript)
- Tailwind CSS
- GSAP (animations)
- Axios (API)
- Zustand (state)
- React Router
- Recharts (charts)

## Dev Setup
1. Install Node.js 18+
2. cd Frontend
3. Copy env and edit if needed:
   - `cp .env.example .env`
4. Install deps:
   - `npm install`
5. Start dev server:
   - `npm run dev`

The Vite dev server proxies `/api/*` requests to your Flask backend at `VITE_API_BASE_URL` (default http://127.0.0.1:8000), avoiding CORS issues.

## Backend
Run Flask backend:

```bash
python Backend/flask_backend.py --host 127.0.0.1 --port 8000
```

Endpoints used:
- `GET /health`
- `POST /analyze-file` (multipart/form-data)
- `POST /analyze-text` (JSON)

## Live Streaming (WebSocket)
This UI includes a Live page that expects a WS endpoint (default `VITE_WS_URL`). Your current Flask app doesn't expose a WS route yet. Options:
- Add Flask-SocketIO or `websockets` server to receive microphone chunks (audio/webm) and run the same pipeline periodically.
- Or keep the Live page disabled until WS is implemented.

## Build
```
npm run build
npm run preview
```

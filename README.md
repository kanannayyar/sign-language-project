# Inclusive Classroom AI

Vite + React frontend with a FastAPI backend for real-time classroom speech-to-text.

Teacher speaks into the microphone, the Python backend recognizes speech, and transcript chunks stream to the lesson page through WebSocket.

## Frontend Setup

```bash
npm install
npm run dev
```

Open the Vite URL, usually `http://localhost:5173`.

## Backend Setup

In a second terminal:

```bash
pip install -r requirements.txt
uvicorn backend_server:app --host 127.0.0.1 --port 8000 --reload
```

The backend runs at `http://127.0.0.1:8000`.

## Environment Variables

The frontend defaults to these values. You can create a local `.env` file later if you need to change them:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_WS_URL=ws://127.0.0.1:8000/ws/transcript
```

## How the Connection Works

`src/hooks/useSpeechSocket.js` checks `GET /health`, calls `POST /start-listening` and `POST /stop-listening`, and receives live transcript messages from `ws://127.0.0.1:8000/ws/transcript`.

The backend file `backend_server.py` keeps the microphone listener in a background thread so FastAPI and the WebSocket can stay responsive.

## Build

```bash
npm run build
```

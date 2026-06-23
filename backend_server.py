import asyncio
import logging
import queue
import threading
from typing import Any

import speech_recognition as sr
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware


logging.basicConfig(level=logging.INFO, format="[%(asctime)s] %(message)s")
logger = logging.getLogger("inclusive-classroom-ai")

app = FastAPI(title="Inclusive Classroom AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SpeechToTextService:
    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()
        self.loop: asyncio.AbstractEventLoop | None = None
        self.broadcaster_task: asyncio.Task[None] | None = None
        self.transcript_queue: asyncio.Queue[dict[str, Any]] | None = None
        self.audio_queue: queue.Queue[sr.AudioData] = queue.Queue()
        self.lock = threading.Lock()
        self.stop_event = threading.Event()
        self.listener_thread: threading.Thread | None = None
        self.recognition_thread: threading.Thread | None = None
        self.is_listening = False

    def attach_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self.loop = loop
        self.transcript_queue = asyncio.Queue()
        self.broadcaster_task = loop.create_task(self._broadcast_from_queue())

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.clients.add(websocket)
        logger.info("WebSocket connected. clients=%s", len(self.clients))
        await websocket.send_json(
            {
                "type": "status",
                "message": "WebSocket connected",
                "listening": self.is_listening,
            }
        )

    def disconnect(self, websocket: WebSocket) -> None:
        self.clients.discard(websocket)
        logger.info("WebSocket disconnected. clients=%s", len(self.clients))

    async def broadcast(self, payload: dict[str, Any]) -> None:
        disconnected_clients: list[WebSocket] = []

        for websocket in list(self.clients):
            try:
                await websocket.send_json(payload)
            except Exception:
                disconnected_clients.append(websocket)

        for websocket in disconnected_clients:
            self.disconnect(websocket)

    async def _broadcast_from_queue(self) -> None:
        if self.transcript_queue is None:
            return

        while True:
            payload = await self.transcript_queue.get()
            if payload.get("type") == "transcript":
                logger.info("Text sent to WebSocket: %s", payload.get("text"))
            await self.broadcast(payload)

    def enqueue_message(self, payload: dict[str, Any]) -> None:
        if not self.loop or not self.loop.is_running() or self.transcript_queue is None:
            return

        self.loop.call_soon_threadsafe(self.transcript_queue.put_nowait, payload)

    def start(self) -> dict[str, Any]:
        with self.lock:
            if self.is_listening:
                logger.info("Start requested while already listening")
                return {
                    "ok": True,
                    "status": "already_listening",
                    "message": "Backend is already listening",
                }

            self._clear_audio_queue()
            self.stop_event.clear()
            self.is_listening = True
            self.listener_thread = threading.Thread(target=self._microphone_loop, daemon=True)
            self.recognition_thread = threading.Thread(target=self._recognition_loop, daemon=True)
            self.listener_thread.start()
            self.recognition_thread.start()

        logger.info("Microphone started")
        self.enqueue_message(
            {
                "type": "status",
                "message": "Listening started",
                "listening": True,
            }
        )
        return {
            "ok": True,
            "status": "listening",
            "message": "Microphone listening started",
        }

    def stop(self) -> dict[str, Any]:
        with self.lock:
            if not self.is_listening:
                logger.info("Stop requested while not listening")
                return {
                    "ok": True,
                    "status": "not_listening",
                    "message": "Backend was not listening",
                }

            self.stop_event.set()
            self.is_listening = False

        logger.info("Listening stopped")
        self.enqueue_message(
            {
                "type": "status",
                "message": "Listening stopped",
                "listening": False,
            }
        )
        return {
            "ok": True,
            "status": "stopped",
            "message": "Microphone listening stopped",
        }

    def _clear_audio_queue(self) -> None:
        while True:
            try:
                self.audio_queue.get_nowait()
            except queue.Empty:
                return

    def _build_listening_recognizer(self) -> sr.Recognizer:
        recognizer = sr.Recognizer()
        recognizer.dynamic_energy_threshold = True
        recognizer.pause_threshold = 0.6
        recognizer.phrase_threshold = 0.25
        recognizer.non_speaking_duration = 0.35
        return recognizer

    def _microphone_loop(self) -> None:
        recognizer = self._build_listening_recognizer()

        try:
            with sr.Microphone() as source:
                self.enqueue_message(
                    {
                        "type": "status",
                        "message": "Adjusting for classroom background noise",
                        "listening": True,
                    }
                )
                recognizer.adjust_for_ambient_noise(source, duration=0.35)

                while not self.stop_event.is_set():
                    try:
                        logger.info("Listening chunk started")
                        audio = recognizer.listen(source, timeout=1, phrase_time_limit=3)
                        self.audio_queue.put(audio)
                    except sr.WaitTimeoutError:
                        logger.info("Microphone timeout: no speech detected")
                        continue
        except Exception as exc:
            logger.exception("Microphone is not available")
            self.enqueue_message(
                {
                    "type": "error",
                    "message": f"Microphone is not available: {exc}",
                    "listening": False,
                }
            )
        finally:
            with self.lock:
                self.is_listening = False
                self.stop_event.set()

            self.enqueue_message(
                {
                    "type": "status",
                    "message": "Listening stopped",
                    "listening": False,
                }
            )

    def _recognition_loop(self) -> None:
        recognizer = sr.Recognizer()

        while not self.stop_event.is_set() or not self.audio_queue.empty():
            try:
                audio = self.audio_queue.get(timeout=0.5)
            except queue.Empty:
                continue

            try:
                text = recognizer.recognize_google(audio)
            except sr.UnknownValueError:
                logger.info("Speech was not recognized")
                self.enqueue_message(
                    {
                        "type": "status",
                        "message": "Speech was not recognized",
                        "listening": self.is_listening,
                    }
                )
                continue
            except sr.RequestError as exc:
                logger.exception("Speech recognition request failed")
                self.enqueue_message(
                    {
                        "type": "error",
                        "message": f"Speech recognition service error: {exc}",
                        "listening": self.is_listening,
                    }
                )
                continue

            clean_text = text.strip()
            if clean_text and not self.stop_event.is_set():
                logger.info("Chunk recognized: %s", clean_text)
                self.enqueue_message(
                    {
                        "type": "transcript",
                        "text": clean_text,
                        "listening": True,
                    }
                )


speech_service = SpeechToTextService()


@app.on_event("startup")
async def startup() -> None:
    speech_service.attach_loop(asyncio.get_running_loop())


@app.get("/health")
async def health() -> dict[str, Any]:
    return {
        "ok": True,
        "status": "healthy",
        "listening": speech_service.is_listening,
        "websocket_clients": len(speech_service.clients),
    }


@app.post("/start-listening")
async def start_listening() -> dict[str, Any]:
    return speech_service.start()


@app.post("/stop-listening")
async def stop_listening() -> dict[str, Any]:
    return speech_service.stop()


@app.websocket("/ws/transcript")
async def transcript_websocket(websocket: WebSocket) -> None:
    await speech_service.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        speech_service.disconnect(websocket)
    except Exception:
        speech_service.disconnect(websocket)

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const websocketUrl = import.meta.env.VITE_WS_URL || 'ws://127.0.0.1:8000/ws/transcript';
const placeholderTranscript = 'Teacher speech will appear here in real time...';

export default function useSpeechSocket() {
  const socketRef = useRef(null);
  const connectionPromiseRef = useRef(null);
  const [status, setStatus] = useState('Backend not connected');
  const [error, setError] = useState('');
  const [isBackendConnected, setIsBackendConnected] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcriptHistory, setTranscriptHistory] = useState([]);

  const transcript = transcriptHistory.length > 0 ? transcriptHistory.join('\n') : placeholderTranscript;

  const appendTranscript = useCallback((text) => {
    const cleanText = text.trim();
    if (!cleanText) {
      return;
    }

    setTranscriptHistory((current) => [...current, cleanText].slice(-30));
  }, []);

  const checkBackendHealth = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/health`);
      if (!response.ok) {
        throw new Error(`Health check failed with status ${response.status}`);
      }

      const data = await response.json();
      setError('');
      setIsBackendConnected(true);
      setIsListening(Boolean(data.listening));
      setStatus(data.listening ? 'Listening' : 'Backend connected');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Backend health check failed';
      setIsBackendConnected(false);
      setIsListening(false);
      setStatus('Error');
      setError(`Backend not running or unreachable. Start FastAPI on ${apiBaseUrl}. ${message}`);
      return { ok: false, message };
    }
  }, []);

  const connectWebSocket = useCallback(() => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      return Promise.resolve(true);
    }

    if (socketRef.current?.readyState === WebSocket.CONNECTING && connectionPromiseRef.current) {
      return connectionPromiseRef.current;
    }

    connectionPromiseRef.current = new Promise((resolve, reject) => {
      const socket = new WebSocket(websocketUrl);
      socketRef.current = socket;
      let settled = false;

      const finish = (callback, value) => {
        if (!settled) {
          settled = true;
          connectionPromiseRef.current = null;
          callback(value);
        }
      };

      const timeoutId = window.setTimeout(() => {
        console.error('Transcript WebSocket connection timed out');
        socket.close();
        finish(reject, new Error('WebSocket connection timed out'));
      }, 4000);

      socket.onopen = () => {
        console.info('Transcript WebSocket connected');
        window.clearTimeout(timeoutId);
        setError('');
        setIsBackendConnected(true);
        setStatus('Backend connected');
        finish(resolve, true);
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === 'transcript' && message.text) {
            console.info('Transcript chunk received:', message.text);
            appendTranscript(message.text);
            setError('');
            setStatus('Listening');
            setIsBackendConnected(true);
            setIsListening(true);
            return;
          }

          if (message.type === 'error') {
            console.error('Backend speech error:', message.message);
            setError(message.message || 'Backend error');
            setStatus('Error');
            setIsListening(Boolean(message.listening));
            setIsBackendConnected(true);
            return;
          }

          if (message.type === 'status') {
            setStatus(message.message || (message.listening ? 'Listening' : 'Backend connected'));
            setIsListening(Boolean(message.listening));
            setIsBackendConnected(true);
          }
        } catch {
          appendTranscript(event.data);
        }
      };

      socket.onerror = () => {
        console.error('Transcript WebSocket error');
        window.clearTimeout(timeoutId);
        setIsBackendConnected(false);
        setIsListening(false);
        setStatus('Error');
        setError(`Could not connect to transcript WebSocket at ${websocketUrl}.`);
        finish(reject, new Error('WebSocket connection failed'));
      };

      socket.onclose = () => {
        console.info('Transcript WebSocket disconnected');
        window.clearTimeout(timeoutId);
        if (socketRef.current === socket) {
          socketRef.current = null;
        }
        setIsListening(false);
        setIsBackendConnected(false);

        if (!settled) {
          finish(reject, new Error('WebSocket closed before connecting'));
        }
      };
    });

    return connectionPromiseRef.current;
  }, [appendTranscript]);

  const disconnectWebSocket = useCallback(() => {
    socketRef.current?.close();
    socketRef.current = null;
    connectionPromiseRef.current = null;
    setTranscriptHistory([]);
    setIsListening(false);
    setIsBackendConnected(false);
    setStatus('Stopped');
  }, []);

  const startListening = useCallback(async () => {
    try {
      setError('');
      await connectWebSocket();

      // The backend opens the microphone and streams each recognized chunk through /ws/transcript.
      const response = await fetch(`${apiBaseUrl}/start-listening`, { method: 'POST' });
      const data = await response.json();

      if (!response.ok || data.ok === false) {
        throw new Error(data.message || 'Could not start microphone listening');
      }

      setIsListening(true);
      setIsBackendConnected(true);
      setStatus(data.status === 'already_listening' ? 'Listening' : data.message || 'Listening');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not start listening';
      setIsListening(false);
      setStatus('Error');
      setError(`Start listening failed. ${message}`);
      return { ok: false, message };
    }
  }, [connectWebSocket]);

  const stopListening = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/stop-listening`, { method: 'POST' });
      const data = await response.json();

      if (!response.ok || data.ok === false) {
        throw new Error(data.message || 'Could not stop microphone listening');
      }

      setError('');
      setIsListening(false);
      setIsBackendConnected(true);
      setStatus(data.status === 'not_listening' ? 'Stopped' : data.message || 'Stopped');
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not stop listening';
      setIsListening(false);
      setStatus('Error');
      setError(`Stop listening failed. ${message}`);
      return { ok: false, message };
    }
  }, []);

  useEffect(() => {
    checkBackendHealth();
    return () => {
      socketRef.current?.close();
    };
  }, [checkBackendHealth]);

  return useMemo(
    () => ({
      apiBaseUrl,
      websocketUrl,
      status,
      error,
      isBackendConnected,
      isListening,
      transcript,
      transcriptHistory,
      checkBackendHealth,
      startListening,
      stopListening,
      connectWebSocket,
      disconnectWebSocket,
    }),
    [
      status,
      error,
      isBackendConnected,
      isListening,
      transcript,
      transcriptHistory,
      checkBackendHealth,
      startListening,
      stopListening,
      connectWebSocket,
      disconnectWebSocket,
    ],
  );
}

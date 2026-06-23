import useSpeechSocket from '../hooks/useSpeechSocket.js';

export default function LessonPage({ onNavigate }) {
  const {
    apiBaseUrl,
    websocketUrl,
    status,
    error,
    isBackendConnected,
    isListening,
    transcript,
    checkBackendHealth,
    startListening,
    stopListening,
    connectWebSocket,
    disconnectWebSocket,
  } = useSpeechSocket();

  return (
    <main className="lesson-page">
      <header className="lesson-topbar">
        <button className="back-link" onClick={() => onNavigate('/')} type="button">
          <span aria-hidden="true">&lt;</span>
          Dashboard
        </button>
        <span className="topbar-divider" aria-hidden="true" />
        <h1>Inclusive Classroom AI</h1>
        <div className={`connection-pill ${isListening ? 'listening' : isBackendConnected ? 'connected' : ''}`}>
          <span aria-hidden="true">{isListening || isBackendConnected ? 'on' : '!'}</span>
          {status}
        </div>
      </header>

      <section className="lesson-controls" aria-label="Lesson controls">
        <button className="primary-button" onClick={startListening} type="button">
          <span aria-hidden="true">&gt;</span>
          Start Listening
        </button>
        <button className="secondary-button stop-button" onClick={stopListening} type="button">
          <span aria-hidden="true">[]</span>
          Stop Listening
        </button>
        <button className="soft-button" onClick={disconnectWebSocket} type="button">
          <span aria-hidden="true">x</span>
          Clear
        </button>
        <button className="soft-button" onClick={connectWebSocket} type="button">
          Demo Mode
        </button>
        <span className="control-divider" aria-hidden="true" />
        <label className="select-control">
          <span>Language</span>
          <select defaultValue="English">
            <option>English</option>
            <option>Hindi</option>
            <option>Tamil</option>
          </select>
        </label>
        <label className="select-control">
          <span>Subject</span>
          <select defaultValue="Science">
            <option>Science</option>
            <option>Math</option>
            <option>History</option>
          </select>
        </label>
        <button className="screen-reader-button" onClick={checkBackendHealth} type="button">
          Check backend status
        </button>
      </section>

      {error ? <section className="error-banner">{error}</section> : null}

      <section className="status-panel">
        <div>
          <p className="section-kicker">Backend connection status</p>
          <strong>{status}</strong>
        </div>
        <dl>
          <div>
            <dt>API base URL</dt>
            <dd>{apiBaseUrl}</dd>
          </div>
          <div>
            <dt>WebSocket URL</dt>
            <dd>{websocketUrl}</dd>
          </div>
        </dl>
      </section>

      <section className="classroom-layout">
        <article className="transcript-card">
          <p className="section-kicker">Live caption</p>
          <div className="transcript-box" aria-live="polite">
            {transcript}
          </div>
        </article>

        <article className="classroom-card">
          <p className="section-kicker">Left section</p>
          <h2>Sign-language video placeholder</h2>
          <div className="video-placeholder">
            <div className="play-icon" />
            <p>Sign-language lesson video will appear here.</p>
          </div>
        </article>

        <article className="classroom-card">
          <p className="section-kicker">Right section</p>
          <h2>Concept image visual placeholder</h2>
          <div className="concept-placeholder">
            <div className="concept-sun" />
            <div className="concept-line wide" />
            <div className="concept-line" />
            <div className="concept-line short" />
          </div>
        </article>
      </section>
    </main>
  );
}

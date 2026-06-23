const features = [
  {
    id: 'speech-recognition',
    label: 'Real-time speech recognition',
    eyebrow: 'Live captions',
    body: 'Prepare lessons for instant captions that help hearing-impaired students follow teacher speech.',
  },
  {
    id: 'sign-language',
    label: 'Sign-language learning support',
    eyebrow: 'Sign support',
    body: 'Keep sign-language video support close to the transcript so students can learn with more context.',
  },
  {
    id: 'concept-visuals',
    label: 'Concept visuals',
    eyebrow: 'Visual learning',
    body: 'Reserve space for diagrams, concept images, and classroom visuals that make abstract topics easier.',
  },
  {
    id: 'accessibility',
    label: 'Inclusive classroom accessibility',
    eyebrow: 'Access for all',
    body: 'Bring captions, signs, and visual aids together in one clean classroom workspace.',
  },
];

export default function HomePage({ onNavigate }) {
  const scrollToSection = (sectionId) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="home-page">
      <header className="top-nav">
        <button className="brand-link" onClick={() => scrollToSection('home')} type="button">
          Inclusive Classroom AI
        </button>
        <nav className="nav-actions" aria-label="Home page sections">
          <button onClick={() => scrollToSection('features')} type="button">
            Features
          </button>
          <button onClick={() => scrollToSection('workflow')} type="button">
            How it works
          </button>
          <button className="nav-primary" onClick={() => onNavigate('/lesson')} type="button">
            Start Lesson
          </button>
        </nav>
      </header>

      <section className="hero-section" id="home">
        <div className="hero-content">
          <p className="section-kicker">Accessibility-first education</p>
          <h1>Inclusive Classroom AI</h1>
          <p className="hero-description">
            A hackathon-ready classroom accessibility interface that helps make lessons easier to follow for
            hearing-impaired students through live transcripts, sign-language support, and concept visuals.
          </p>
          <div className="hero-buttons">
            <button className="primary-button" onClick={() => onNavigate('/lesson')} type="button">
              Start Lesson
            </button>
            <button className="secondary-button" onClick={() => scrollToSection('features')} type="button">
              View Features
            </button>
          </div>
        </div>

        <div className="hero-board" aria-label="Classroom accessibility preview">
          <div className="caption-preview">
            <span>Live transcript</span>
            <strong>Teacher speech appears as readable captions.</strong>
            <p>Students can follow the lesson without waiting for notes.</p>
          </div>
          <div className="mini-preview sign-preview">
            <span>Sign video</span>
          </div>
          <div className="mini-preview visual-preview">
            <span>Concept image</span>
          </div>
        </div>
      </section>

      <section className="features-section" id="features">
        <div className="section-heading">
          <p className="section-kicker">Core features</p>
          <h2>Everything a student needs during class.</h2>
        </div>
        <div className="feature-grid">
          {features.map((feature) => (
            <button
              className="feature-card"
              key={feature.id}
              onClick={() => scrollToSection(feature.id)}
              type="button"
            >
              <span>{feature.eyebrow}</span>
              <h3>{feature.label}</h3>
              <p>{feature.body}</p>
            </button>
          ))}
        </div>
      </section>

      {features.map((feature, index) => (
        <section className="feature-detail" id={feature.id} key={feature.id}>
          <div className="detail-graphic" aria-hidden="true">
            <span>{String(index + 1).padStart(2, '0')}</span>
            <div className={`detail-shape detail-shape-${index + 1}`} />
          </div>
          <div className="detail-copy">
            <p className="section-kicker">{feature.eyebrow}</p>
            <h2>{feature.label}</h2>
            <p>{feature.body}</p>
            <button className="text-button" onClick={() => scrollToSection('workflow')} type="button">
              See classroom flow
            </button>
          </div>
        </section>
      ))}

      <section className="workflow-section" id="workflow">
        <div className="section-heading">
          <p className="section-kicker">Future backend flow</p>
          <h2>Ready for real-time speech-to-text integration.</h2>
        </div>
        <div className="workflow-list">
          <div>Teacher speech</div>
          <div>Python backend</div>
          <div>Live transcript</div>
          <div>Sign video</div>
          <div>Concept visual</div>
        </div>
        <button className="primary-button" onClick={() => onNavigate('/lesson')} type="button">
          Open Lesson Page
        </button>
      </section>
    </main>
  );
}

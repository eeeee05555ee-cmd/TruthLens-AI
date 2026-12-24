import React, { useState } from 'react';
import {
  ShieldCheckIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  SparklesIcon,
  CpuIcon,
  ScanSearchIcon,
  ZapIcon,
  GaugeIcon,
  FileTextIcon,
  HistoryIcon,
  ArrowRightIcon,
  MenuIcon,
  CloseIcon,
  EyeIcon,
  InfoIcon,
  ImageIcon,
  UploadCloudIcon,
} from './Icons';

const FEATURES = [
  {
    icon: CpuIcon,
    accent: 'blue',
    title: 'AI-Powered Analysis',
    description:
      'Breaks down headlines and article paragraphs into structured linguistic cues, urgency markers, and attribution patterns.',
  },
  {
    icon: ShieldCheckIcon,
    accent: 'purple',
    title: 'Fake News Detection',
    description:
      'Highlights sensationalist framing, unverified viral tropes, and balanced reporting signals with clear REAL or FAKE outcomes.',
  },
  {
    icon: ZapIcon,
    accent: 'cyan',
    title: 'Real-Time Text Analysis',
    description:
      'Instant interactive evaluation right inside the browser UI — paste text or load built-in samples with responsive feedback.',
  },
  {
    icon: GaugeIcon,
    accent: 'indigo',
    title: 'Confidence Score',
    description:
      'Displays a visual percentage gauge and signal-strength bars so you can see how strongly linguistic cues lean each way.',
  },
  {
    icon: FileTextIcon,
    accent: 'blue',
    title: 'Detailed Explanations',
    description:
      'Explains every demo prediction with specific phrase tags and transparent reasoning bullets instead of a black-box label.',
  },
  {
    icon: HistoryIcon,
    accent: 'purple',
    title: 'Analysis History',
    description:
      'Tracks your checked headlines during the session with instant search, REAL/FAKE filtering, deletion, and one-click reload.',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Paste News',
    description: 'Enter a suspicious headline or news article.',
    caption: 'Optional headline + article text',
    renderIllustration: () => (
      <div className="step-illus step-illus-paste" aria-hidden="true">
        <div className="illus-bar">
          <span className="illus-dot" />
          <span className="illus-dot" />
          <span className="illus-dot" />
        </div>
        <div className="illus-line w-85 accent-line" />
        <div className="illus-line w-100" />
        <div className="illus-line w-70" />
        <span className="illus-pill-tag">Paste Claim</span>
      </div>
    ),
  },
  {
    number: '02',
    title: 'AI Analysis',
    description: 'The application analyzes the submitted text.',
    caption: 'Scanning cues & framing',
    renderIllustration: () => (
      <div className="step-illus step-illus-scan" aria-hidden="true">
        <div className="illus-scan-beam" />
        <div className="illus-nodes">
          <span className="illus-node n-1" />
          <span className="illus-node n-2" />
          <span className="illus-node n-3" />
        </div>
        <div className="illus-scan-core">
          <ScanSearchIcon className="icon-md" />
        </div>
      </div>
    ),
  },
  {
    number: '03',
    title: 'View Results',
    description: 'See the classification, confidence score and explanation.',
    caption: 'REAL / FAKE + Breakdown',
    renderIllustration: () => (
      <div className="step-illus step-illus-result" aria-hidden="true">
        <div className="illus-verdict-row">
          <span className="illus-badge-real">REAL</span>
          <span className="illus-pct">92%</span>
        </div>
        <div className="illus-meter">
          <div className="illus-meter-fill" />
        </div>
        <div className="illus-line w-90" />
        <div className="illus-line w-65" />
      </div>
    ),
  },
];

const WHY_REASONS = [
  {
    icon: ZapIcon,
    title: 'Easy to use',
    text: 'Clean workspace with one-click sample presets, keyboard shortcuts, and clear visual hierarchy for any reader.',
  },
  {
    icon: SparklesIcon,
    title: 'Fast analysis experience',
    text: 'Paste a headline or paragraph and inspect staged feedback, signal meters, and matched cues in seconds.',
  },
  {
    icon: GaugeIcon,
    title: 'Clear results',
    text: 'Every verdict pairs a confidence gauge with plain-English explanations and highlighted textual indicators.',
  },
  {
    icon: EyeIcon,
    title: 'Think critically about online info',
    text: 'Encourages readers to spot emotional clickbait, verify citations, and question sensational claims before sharing.',
  },
];

export default function LandingPage({ onStartVerifying, totalHistoryCount }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (sectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="lp-shell">
      <div className="lp-glow lp-glow-blue" aria-hidden="true" />
      <div className="lp-glow lp-glow-purple" aria-hidden="true" />
      <div className="lp-grid-overlay" aria-hidden="true" />

      {/* Navigation Bar */}
      <header className="lp-nav-wrap">
        <nav className="lp-nav" aria-label="Primary navigation">
          <a
            href="#hero"
            className="lp-brand"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('hero');
            }}
          >
            <span className="lp-brand-mark" aria-hidden="true">
              <ShieldCheckIcon className="icon-lg" />
            </span>
            <span className="lp-brand-text">
              <span className="lp-brand-name">TruthLens AI</span>
              <span className="lp-brand-tag">Credibility Intelligence</span>
            </span>
          </a>

          <div className="lp-nav-links">
            <a
              href="#hero"
              className="lp-nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('hero');
              }}
            >
              Home
            </a>
            <a
              href="#features"
              className="lp-nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('features');
              }}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="lp-nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('how-it-works');
              }}
            >
              How It Works
            </a>
            <a
              href="#about"
              className="lp-nav-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('about');
              }}
            >
              About
            </a>
          </div>

          <div className="lp-nav-cta-group">
            <button type="button" className="lp-btn-nav" onClick={() => onStartVerifying('text')}>
              <span>Get Started</span>
              <ArrowRightIcon className="icon-xs" />
            </button>

            <button
              type="button"
              className="lp-mobile-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <CloseIcon className="icon-sm" /> : <MenuIcon className="icon-sm" />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="lp-mobile-drawer animate-reveal">
            <a
              href="#hero"
              className="lp-mobile-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('hero');
              }}
            >
              Home
            </a>
            <a
              href="#features"
              className="lp-mobile-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('features');
              }}
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="lp-mobile-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('how-it-works');
              }}
            >
              How It Works
            </a>
            <a
              href="#about"
              className="lp-mobile-link"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('about');
              }}
            >
              About
            </a>
            <button
              type="button"
              className="lp-btn-primary lp-mobile-cta"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartVerifying('text');
              }}
            >
              <span>Get Started</span>
              <ArrowRightIcon className="icon-sm" />
            </button>
          </div>
        )}
      </header>

      <main className="lp-main">
        {/* Hero Section */}
        <section id="hero" className="lp-hero">
          <div className="lp-hero-copy">
            <div className="lp-kicker">
              <SparklesIcon className="icon-xs" />
              <span>Interactive AI News Verification Preview</span>
            </div>

            <h1 className="lp-hero-title">
              Don&apos;t Believe Everything You Read.{' '}
              <span className="lp-gradient-text">Verify It.</span>
            </h1>

            <p className="lp-hero-subtitle">
              Discover the truth behind online news with AI-powered analysis. Check suspicious
              headlines and articles, understand their credibility, and make informed decisions.
            </p>

            <div className="lp-hero-actions">
              <button type="button" className="lp-btn-primary" onClick={() => onStartVerifying('text')}>
                <span>Start Verifying →</span>
              </button>
              <button
                type="button"
                className="lp-btn-secondary"
                onClick={() => handleNavClick('how-it-works')}
              >
                <span>How It Works</span>
              </button>
            </div>

            <div className="lp-hero-meta">
              <div className="lp-meta-item">
                <CheckCircleIcon className="icon-xs text-real" />
                <span>Instant Browser Demo</span>
              </div>
              <div className="lp-meta-item">
                <ShieldCheckIcon className="icon-xs text-cyan" />
                <span>{totalHistoryCount} Pre-loaded Examples Ready</span>
              </div>
              <div className="lp-meta-item">
                <InfoIcon className="icon-xs text-purple" />
                <span>Explainable Signal Breakdown</span>
              </div>
            </div>
          </div>

          {/* Futuristic Hero Illustration */}
          <div className="lp-hero-visual" aria-hidden="true">
            <div className="lp-visual-aura" />

            <div className="lp-scanner-stage">
              <div className="lp-scan-line" />

              {/* Central AI Shield Hub */}
              <div className="lp-core-panel">
                <div className="lp-core-header">
                  <span className="lp-core-status">
                    <span className="pulse-dot" />
                    AI Verification Engine
                  </span>
                  <span className="lp-core-tag">Linguistic Scan</span>
                </div>

                <div className="lp-shield-orbit">
                  <div className="lp-orbit-ring ring-outer" />
                  <div className="lp-orbit-ring ring-inner" />
                  <div className="lp-shield-core">
                    <ShieldCheckIcon className="lp-shield-svg" />
                  </div>
                </div>

                <div className="lp-core-bars">
                  <div className="lp-core-bar-row">
                    <span>Source Attribution</span>
                    <div className="lp-bar-track">
                      <div className="lp-bar-fill bar-blue" style={{ width: '88%' }} />
                    </div>
                  </div>
                  <div className="lp-core-bar-row">
                    <span>Sensationalism Check</span>
                    <div className="lp-bar-track">
                      <div className="lp-bar-fill bar-purple" style={{ width: '74%' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating REAL Card */}
              <div className="lp-float-card lp-float-real">
                <div className="lp-float-top">
                  <span className="mini-badge badge-real">
                    <CheckCircleIcon className="icon-xs" /> REAL
                  </span>
                  <span className="lp-float-score text-real">95%</span>
                </div>
                <p className="lp-float-headline">
                  European Grid Operators Report Record 47% Renewable Electricity Share
                </p>
                <div className="lp-float-meter">
                  <div className="fill-real" style={{ width: '95%' }} />
                </div>
              </div>

              {/* Floating FAKE Card */}
              <div className="lp-float-card lp-float-fake">
                <div className="lp-float-top">
                  <span className="mini-badge badge-fake">
                    <AlertTriangleIcon className="icon-xs" /> FAKE
                  </span>
                  <span className="lp-float-score text-fake">95%</span>
                </div>
                <p className="lp-float-headline">
                  SHOCKING TRUTH: Miracle Cure They Don&apos;t Want You to Know!!!
                </p>
                <div className="lp-float-meter">
                  <div className="fill-fake" style={{ width: '95%' }} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="lp-section">
          <div className="lp-section-head">
            <span className="lp-section-eyebrow">Platform Capabilities</span>
            <h2 className="lp-section-title">Everything You Need to Inspect Online News</h2>
            <p className="lp-section-subtitle">
              Built to turn raw headlines and viral articles into readable credibility insights.
            </p>
          </div>

          <div className="lp-features-grid">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="lp-glass-card lp-feature-card">
                  <div className={`lp-feature-icon accent-${feature.accent}`}>
                    <Icon className="icon-lg" />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="lp-section">
          <div className="lp-section-head">
            <span className="lp-section-eyebrow">Simple 3-Step Workflow</span>
            <h2 className="lp-section-title">How TruthLens AI Works</h2>
            <p className="lp-section-subtitle">
              Go from a suspicious headline to a clear linguistic breakdown in three steps.
            </p>
          </div>

          <div className="lp-steps-grid">
            {STEPS.map((step) => (
              <article key={step.number} className="lp-glass-card lp-step-card">
                <div className="lp-step-top">
                  <span className="lp-step-num">Step {step.number}</span>
                  <span className="lp-step-caption">{step.caption}</span>
                </div>
                {step.renderIllustration()}
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Image & Screenshot OCR Section */}
        <section id="screenshot-ocr" className="lp-section">
          <div className="lp-ocr-panel">
            <div className="lp-ocr-copy">
              <span className="lp-section-eyebrow">Browser OCR Technology</span>
              <h2 className="lp-section-title">Verify News. Even From Screenshots.</h2>
              <p className="lp-about-lead">
                Upload screenshots, social media posts and newspaper clippings. Our OCR technology
                extracts the text so you can check suspicious news.
              </p>

              <div className="lp-ocr-chips">
                <span className="lp-ocr-format-chip">JPG / JPEG</span>
                <span className="lp-ocr-format-chip">PNG</span>
                <span className="lp-ocr-format-chip">WEBP</span>
                <span className="lp-ocr-format-chip">Tesseract.js Browser OCR</span>
              </div>

              <div className="lp-ocr-actions">
                <button
                  type="button"
                  className="lp-btn-primary"
                  onClick={() => onStartVerifying('image')}
                >
                  <ImageIcon className="icon-sm" />
                  <span>Try Image Verification →</span>
                </button>
              </div>
            </div>

            <div className="lp-ocr-visual" aria-hidden="true">
              <div className="lp-ocr-mock-upload">
                <div className="lp-ocr-drop-head">
                  <span className="lp-ocr-file-pill">
                    <ImageIcon className="icon-xs text-cyan" />
                    <span>viral-screenshot.png</span>
                  </span>
                  <span className="lp-ocr-status-tag">OCR Scanning 94%</span>
                </div>

                <div className="lp-ocr-preview-mock">
                  <div className="lp-ocr-laser" />
                  <div className="lp-ocr-img-badge">
                    <UploadCloudIcon className="icon-md text-cyan" />
                    <span>Captured News Screenshot</span>
                  </div>
                  <div className="lp-ocr-fake-headline">
                    &ldquo;SHOCKING: Unverified Post Circulating Online...&rdquo;
                  </div>
                  <div className="lp-ocr-scan-lines">
                    <span className="illus-line w-100" />
                    <span className="illus-line w-85" />
                  </div>
                </div>

                <div className="lp-ocr-extract-arrow">
                  <ArrowRightIcon className="icon-sm" />
                  <span>Extracted Editable Text</span>
                </div>

                <div className="lp-ocr-output-mock">
                  <div className="lp-ocr-output-row">
                    <span className="mini-badge badge-fake">FAKE • Demo Score</span>
                    <span className="lp-ocr-conf-text">Editable before check</span>
                  </div>
                  <p className="lp-ocr-output-snippet">
                    Headline and article body extracted directly in your browser — ready for review
                    and demo credibility scoring.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose / About Section */}
        <section id="about" className="lp-section">
          <div className="lp-about-panel">
            <div className="lp-about-intro">
              <span className="lp-section-eyebrow">Why Choose TruthLens AI?</span>
              <h2 className="lp-section-title">
                Designed for Clarity, Speed, and Critical Reading
              </h2>
              <p className="lp-about-lead">
                Misinformation spreads fastest when readers react to emotional headlines without
                context. TruthLens AI organizes key textual signals into a clear, readable layout so
                you can pause and evaluate claims carefully.
              </p>

              <div className="lp-honesty-box">
                <InfoIcon className="icon-sm text-cyan" />
                <div>
                  <strong>Frontend Demo Notice:</strong> This web application currently uses a
                  local browser-based heuristic analyzer to demonstrate the user experience. It does
                  not claim scientifically validated detection accuracy and should be used as an
                  educational critical-thinking aid alongside trusted primary sources.
                </div>
              </div>
            </div>

            <div className="lp-why-grid">
              {WHY_REASONS.map((item) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="lp-why-card">
                    <div className="lp-why-icon">
                      <Icon className="icon-sm" />
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Call To Action Section */}
        <section className="lp-section lp-cta-section">
          <div className="lp-cta-card">
            <div className="lp-cta-glow" aria-hidden="true" />
            <span className="lp-section-eyebrow">Ready to Inspect a Story?</span>
            <h2 className="lp-cta-title">Think Before You Share.</h2>
            <p className="lp-cta-desc">Make information verification your daily habit.</p>
            <button
              type="button"
              className="lp-btn-primary lp-cta-btn"
              onClick={() => onStartVerifying('text')}
            >
              <span>Try TruthLens AI</span>
              <ArrowRightIcon className="icon-sm" />
            </button>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <ShieldCheckIcon className="icon-sm text-cyan" />
            <span>TruthLens AI</span>
            <span className="lp-footer-sep">•</span>
            <span>Interactive Frontend Prototype</span>
          </div>
          <div className="lp-footer-links">
            <button type="button" className="lp-footer-link" onClick={() => handleNavClick('hero')}>
              Home
            </button>
            <button
              type="button"
              className="lp-footer-link"
              onClick={() => handleNavClick('features')}
            >
              Features
            </button>
            <button
              type="button"
              className="lp-footer-link"
              onClick={() => handleNavClick('how-it-works')}
            >
              How It Works
            </button>
            <button
              type="button"
              className="lp-footer-link"
              onClick={() => onStartVerifying('text')}
            >
              Launch Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

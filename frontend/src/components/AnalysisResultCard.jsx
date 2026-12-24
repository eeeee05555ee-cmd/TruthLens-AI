import React from 'react';
import {
  ShieldCheckIcon,
  AlertTriangleIcon,
  ScanSearchIcon,
  InfoIcon,
  CheckCircleIcon,
  FileTextIcon,
  ImageIcon,
} from './Icons';

const LOADING_STAGES = [
  'Cleaning & tokenizing headline and body text...',
  'Scanning sensationalism, urgency & attribution signals...',
  'Computing mock confidence score & explanation...',
];

function getConfidenceLevelText(confidence) {
  if (confidence >= 82) return 'Strong Signal Match';
  if (confidence >= 66) return 'Moderate Signal Match';
  return 'Low / Borderline Confidence';
}

export default function AnalysisResultCard({
  result,
  isAnalyzing,
  loadingStage,
  onLoadIntoEditor,
}) {
  if (isAnalyzing) {
    return (
      <section className="card result-card loading-card" aria-live="polite" aria-busy="true">
        <div className="loading-visual">
          <div className="radar-ring">
            <div className="radar-ring-inner">
              <ScanSearchIcon className="icon-xl pulse-icon" />
            </div>
          </div>
          <h3 className="loading-title">Analyzing News Content</h3>
          <p className="loading-stage">{LOADING_STAGES[loadingStage] || LOADING_STAGES[0]}</p>

          <div className="loading-steps" aria-hidden="true">
            {LOADING_STAGES.map((stage, idx) => (
              <div
                key={stage}
                className={`loading-step-pill ${idx <= loadingStage ? 'is-done' : ''}`}
              >
                <span className="step-dot" />
                <span>Step {idx + 1}</span>
              </div>
            ))}
          </div>

          <div className="skeleton-group" aria-hidden="true">
            <div className="skeleton-line w-75" />
            <div className="skeleton-line w-100" />
            <div className="skeleton-line w-60" />
          </div>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="card result-card empty-result" aria-label="Analysis results">
        <div className="empty-state">
          <div className="empty-icon-wrap">
            <ScanSearchIcon className="icon-xl" />
          </div>
          <h3>Ready to Analyze</h3>
          <p>
            Paste a news headline or article on the left and click <strong>Analyze News</strong>,
            or pick any past entry from your Analysis History to inspect its breakdown.
          </p>
        </div>
      </section>
    );
  }

  const isReal = result.classification === 'REAL';
  const isFromImage = result.source === 'Image';
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (result.confidence / 100) * circumference;

  return (
    <section
      key={result.id}
      className={`card result-card animate-reveal ${isReal ? 'verdict-border-real' : 'verdict-border-fake'}`}
      aria-live="polite"
      aria-labelledby="result-heading"
    >
      <div className="result-header">
        <div>
          <div className="eyebrow">
            {isReal ? <ShieldCheckIcon className="icon-xs" /> : <AlertTriangleIcon className="icon-xs" />}
            <span>Detection Result • {result.timestamp}</span>
          </div>
          <div className="result-source-row">
            <span className={`source-badge ${isFromImage ? 'source-image' : 'source-text'}`}>
              {isFromImage ? <ImageIcon className="icon-xs" /> : <FileTextIcon className="icon-xs" />}
              <span>Source: {isFromImage ? 'Image (OCR)' : 'Text'}</span>
            </span>
            {isFromImage && result.imageName && (
              <span className="result-image-name" title={result.imageName}>
                {result.imageName}
              </span>
            )}
          </div>
          <h2 id="result-heading" className="result-headline-preview">
            {result.headline || 'Untitled News Snippet'}
          </h2>
        </div>

        <div className={`verdict-badge ${isReal ? 'badge-real' : 'badge-fake'}`}>
          {isReal ? <CheckCircleIcon className="icon-sm" /> : <AlertTriangleIcon className="icon-sm" />}
          <span>{result.classification}</span>
        </div>
      </div>

      {/* Confidence Gauge + Summary */}
      <div className="confidence-panel">
        <div className="gauge-wrapper" role="img" aria-label={`Confidence score ${result.confidence} percent`}>
          <svg className="gauge-svg" viewBox="0 0 120 120">
            <circle className="gauge-track" cx="60" cy="60" r={radius} />
            <circle
              className={`gauge-progress ${isReal ? 'stroke-real' : 'stroke-fake'}`}
              cx="60"
              cy="60"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="gauge-center">
            <span className="gauge-value">{result.confidence}%</span>
            <span className="gauge-sub">Confidence</span>
          </div>
        </div>

        <div className="confidence-details">
          <div className="confidence-title-row">
            <span className={`confidence-tag ${isReal ? 'tag-real' : 'tag-fake'}`}>
              {getConfidenceLevelText(result.confidence)}
            </span>
            <span className="word-badge">{result.wordCount} words scanned</span>
          </div>
          <p className="result-summary">{result.summary}</p>

          <div className="confidence-linear-wrap">
            <div className="linear-label-row">
              <span>Visual Confidence Indicator</span>
              <span>{result.confidence}% ({result.classification})</span>
            </div>
            <div className="linear-track">
              <div
                className={`linear-fill ${isReal ? 'fill-real' : 'fill-fake'}`}
                style={{ width: `${result.confidence}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sub-score Indicators */}
      <div className="metrics-breakdown">
        <h3 className="section-mini-title">Linguistic &amp; Structural Indicators</h3>
        <div className="metric-bars-grid">
          <div className="metric-bar-item">
            <div className="metric-bar-head">
              <span>Credibility &amp; Attribution Cues</span>
              <strong>{result.metrics.credibilitySignals}%</strong>
            </div>
            <div className="metric-track">
              <div
                className="metric-fill fill-real"
                style={{ width: `${result.metrics.credibilitySignals}%` }}
              />
            </div>
          </div>

          <div className="metric-bar-item">
            <div className="metric-bar-head">
              <span>Sensationalism / Clickbait Risk</span>
              <strong>{result.metrics.sensationalismRisk}%</strong>
            </div>
            <div className="metric-track">
              <div
                className="metric-fill fill-fake"
                style={{ width: `${result.metrics.sensationalismRisk}%` }}
              />
            </div>
          </div>

          <div className="metric-bar-item">
            <div className="metric-bar-head">
              <span>Tone &amp; Framing Balance</span>
              <strong>{result.metrics.linguisticBalance}%</strong>
            </div>
            <div className="metric-track">
              <div
                className="metric-fill fill-cyan"
                style={{ width: `${result.metrics.linguisticBalance}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Highlighted Signals */}
      {result.signals && result.signals.length > 0 && (
        <div className="signals-section">
          <h3 className="section-mini-title">Detected Cues in Text</h3>
          <div className="signal-chips">
            {result.signals.map((sig, idx) => (
              <span
                key={`${sig.label}-${idx}`}
                className={`signal-chip ${sig.type === 'credible' ? 'chip-credible' : 'chip-risk'}`}
              >
                {sig.type === 'credible' ? '+ ' : '! '}
                {sig.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Explanation */}
      <div className="explanation-section">
        <h3 className="section-mini-title">Explanation of Prediction</h3>
        <ul className="reason-list">
          {result.reasons.map((reason, index) => (
            <li key={index} className="reason-item">
              <span className={`reason-bullet ${isReal ? 'bullet-real' : 'bullet-fake'}`} />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Extracted / Analyzed Text Preview */}
      {result.text && (
        <div className="extracted-preview-box">
          <div className="extracted-preview-head">
            <h3 className="section-mini-title">
              {isFromImage ? 'Extracted Text from Image' : 'Analyzed Article Text'}
            </h3>
            {isFromImage && typeof result.ocrConfidence === 'number' && result.ocrConfidence > 0 && (
              <span className="ocr-conf-pill">OCR Readability: {result.ocrConfidence}%</span>
            )}
          </div>
          <p className="extracted-preview-body">{result.text}</p>
        </div>
      )}

      {/* Footer Disclaimer + Action */}
      <div className="result-footer">
        <div className="disclaimer-note">
          <InfoIcon className="icon-xs" />
          <span>
            Demo mock classification only — OCR extracts text from images, and neither OCR nor mock rules verify whether news is factually true.
          </span>
        </div>

        <button
          type="button"
          className="btn-ghost-sm"
          onClick={() => onLoadIntoEditor(result)}
        >
          <FileTextIcon className="icon-xs" />
          <span>Load Text into Editor</span>
        </button>
      </div>
    </section>
  );
}

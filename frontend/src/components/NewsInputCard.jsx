import React from 'react';
import {
  FileTextIcon,
  ImageIcon,
  ScanSearchIcon,
  SparklesIcon,
  AlertTriangleIcon,
} from './Icons';
import { SAMPLE_ARTICLES } from '../utils/mockAnalyzer';
import ImageDetectionPanel from './ImageDetectionPanel';

export default function NewsInputCard({
  detectionMode,
  onModeChange,
  headline,
  articleText,
  onHeadlineChange,
  onArticleTextChange,
  onAnalyze,
  onClear,
  onSelectPreset,
  isAnalyzing,
  error,
  imageState,
  extractedHeadline,
  extractedText,
  onExtractedHeadlineChange,
  onExtractedTextChange,
  onImageFileSelected,
  onRemoveImage,
  onRunSampleImage,
  onRetryOcr,
  onFallbackBrowserOcr,
  onAnalyzeExtracted,
  imageError,
}) {
  const combinedText = `${headline} ${articleText}`.trim();
  const wordCount = combinedText ? combinedText.split(/\s+/).filter(Boolean).length : 0;
  const charCount = articleText.length + headline.length;

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isAnalyzing) {
      e.preventDefault();
      onAnalyze();
    }
  };

  return (
    <section className="card input-card" aria-labelledby="analyzer-heading">
      <div className="card-header">
        <div>
          <div className="eyebrow">
            {detectionMode === 'image' ? (
              <ImageIcon className="icon-xs" />
            ) : (
              <FileTextIcon className="icon-xs" />
            )}
            <span>
              {detectionMode === 'image'
                ? 'Screenshot & Clipping OCR'
                : 'Input Article or Claim'}
            </span>
          </div>
          <h2 id="analyzer-heading" className="card-title">
            {detectionMode === 'image'
              ? 'Upload News Image for OCR Analysis'
              : 'Paste News Headline & Body Text'}
          </h2>
        </div>

        {detectionMode === 'text' && (
          <span className="shortcut-hint" title="Keyboard shortcut">
            Ctrl + Enter to analyze
          </span>
        )}
      </div>

      {/* Detection Mode Switcher */}
      <div className="mode-switcher" role="tablist" aria-label="Detection input mode">
        <button
          type="button"
          role="tab"
          aria-selected={detectionMode === 'text'}
          className={`mode-tab ${detectionMode === 'text' ? 'is-active' : ''}`}
          onClick={() => onModeChange('text')}
          disabled={isAnalyzing}
        >
          <FileTextIcon className="icon-sm" />
          <span>Text Detection</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={detectionMode === 'image'}
          className={`mode-tab ${detectionMode === 'image' ? 'is-active' : ''}`}
          onClick={() => onModeChange('image')}
          disabled={isAnalyzing}
        >
          <ImageIcon className="icon-sm" />
          <span>Image Detection</span>
          <span className="mode-pill">OCR</span>
        </button>
      </div>

      {detectionMode === 'text' ? (
        <>
          <div className="preset-bar" aria-label="Quick sample articles">
            <span className="preset-label">Try sample:</span>
            <div className="preset-list">
              {SAMPLE_ARTICLES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="preset-chip"
                  onClick={() => onSelectPreset(sample)}
                  disabled={isAnalyzing}
                >
                  <span className={`dot ${sample.badge === 'REAL' ? 'dot-real' : 'dot-fake'}`} />
                  <span>{sample.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-stack" onKeyDown={handleKeyDown}>
            <div className="field-group">
              <label htmlFor="news-headline" className="field-label">
                Headline <span className="field-optional">(optional if included in text below)</span>
              </label>
              <input
                id="news-headline"
                type="text"
                className="text-input"
                placeholder="e.g., European Grid Operators Report Record Renewable Share..."
                value={headline}
                onChange={(e) => onHeadlineChange(e.target.value)}
                disabled={isAnalyzing}
                maxLength={280}
              />
            </div>

            <div className="field-group">
              <label htmlFor="news-body" className="field-label">
                News Article or Social Claim
              </label>
              <textarea
                id="news-body"
                className="text-area"
                rows={7}
                placeholder="Paste a news article, paragraph, or viral headline here to inspect linguistic cues and see a simulated classification..."
                value={articleText}
                onChange={(e) => onArticleTextChange(e.target.value)}
                disabled={isAnalyzing}
              />
              <div className="textarea-meta">
                <span>{wordCount} words • {charCount} characters</span>
                <span>Local browser analysis only</span>
              </div>
            </div>

            {error && (
              <div className="alert-banner alert-error" role="alert">
                <AlertTriangleIcon className="icon-sm" />
                <span>{error}</span>
              </div>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClear}
                disabled={isAnalyzing || (!headline && !articleText)}
              >
                Clear Input
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={onAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <span className="btn-spinner" aria-hidden="true" />
                    <span>Analyzing News...</span>
                  </>
                ) : (
                  <>
                    <ScanSearchIcon className="icon-sm" />
                    <span>Analyze News</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mock-footnote">
            <SparklesIcon className="icon-xs" />
            <span>
              Temporary frontend mock: evaluates phrasing, punctuation, and source-attribution markers directly in React state.
            </span>
          </div>
        </>
      ) : (
        <ImageDetectionPanel
          imageState={imageState}
          extractedHeadline={extractedHeadline}
          extractedText={extractedText}
          onExtractedHeadlineChange={onExtractedHeadlineChange}
          onExtractedTextChange={onExtractedTextChange}
          onFileSelected={onImageFileSelected}
          onRemoveImage={onRemoveImage}
          onRunSampleImage={onRunSampleImage}
          onRetryOcr={onRetryOcr}
          onFallbackBrowserOcr={onFallbackBrowserOcr}
          onAnalyzeExtracted={onAnalyzeExtracted}
          isAnalyzing={isAnalyzing}
          error={imageError}
        />
      )}
    </section>
  );
}

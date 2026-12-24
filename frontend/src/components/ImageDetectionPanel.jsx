import React, { useRef, useState } from 'react';
import {
  ImageIcon,
  UploadCloudIcon,
  RefreshCwIcon,
  TrashIcon,
  ScanSearchIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  SparklesIcon,
} from './Icons';
import { formatFileSize } from '../utils/ocrExtractor';

export default function ImageDetectionPanel({
  imageState,
  extractedHeadline,
  extractedText,
  onExtractedHeadlineChange,
  onExtractedTextChange,
  onFileSelected,
  onRemoveImage,
  onRunSampleImage,
  onRetryOcr,
  onFallbackBrowserOcr,
  onAnalyzeExtracted,
  isAnalyzing,
  error,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const {
    previewUrl,
    fileName,
    fileSize,
    dimensions,
    isExtracting,
    progress,
    statusText,
    ocrConfidence,
    ocrError,
    qualityNote,
    hasRunOcr,
    isLowConfidence,
    canFallback,
    engine,
  } = imageState;

  const triggerFileBrowser = () => {
    if (isExtracting || isAnalyzing) return;
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!isExtracting && !isAnalyzing) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isExtracting || isAnalyzing) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      onFileSelected(droppedFile);
    }
  };

  const wordCount = `${extractedHeadline} ${extractedText}`
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="image-mode-stack">
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="sr-only-input"
        onChange={handleFileInputChange}
        aria-label="Upload news image file"
      />

      {!previewUrl ? (
        <>
          <div className="preset-bar" aria-label="Sample news screenshots for OCR">
            <span className="preset-label">Or test OCR with a generated sample screenshot:</span>
            <div className="preset-list">
              <button
                type="button"
                className="preset-chip"
                onClick={() => onRunSampleImage('real')}
                disabled={isExtracting || isAnalyzing}
              >
                <span className="dot dot-real" />
                <span>News Clipping Screenshot</span>
              </button>
              <button
                type="button"
                className="preset-chip"
                onClick={() => onRunSampleImage('fake')}
                disabled={isExtracting || isAnalyzing}
              >
                <span className="dot dot-fake" />
                <span>Viral Social Post Screenshot</span>
              </button>
            </div>
          </div>

          <div
            className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onClick={triggerFileBrowser}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerFileBrowser();
              }
            }}
            aria-label="Drag and drop or browse to upload a news image"
          >
            <div className="dropzone-icon">
              <UploadCloudIcon className="icon-xl" />
            </div>
            <h3 className="dropzone-title">Drag &amp; Drop News Screenshot Here</h3>
            <p className="dropzone-subtitle">
              Upload social media posts, news articles, or newspaper clippings
            </p>
            <div className="dropzone-actions">
              <span className="btn-browse">
                <ImageIcon className="icon-sm" />
                <span>Browse Image</span>
              </span>
            </div>
            <span className="dropzone-formats">Supports JPG, JPEG, PNG, WEBP • Up to 15 MB</span>
          </div>
        </>
      ) : (
        <div className="image-preview-card">
          <div className="image-preview-top">
            <div className="image-meta-info">
              <ImageIcon className="icon-sm text-cyan" />
              <div className="image-meta-text">
                <span className="image-file-name" title={fileName}>
                  {fileName}
                </span>
                <span className="image-file-specs">
                  {formatFileSize(fileSize)}
                  {dimensions ? ` • ${dimensions.width}×${dimensions.height}px` : ''}
                </span>
              </div>
            </div>

            <div className="image-preview-actions">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={triggerFileBrowser}
                disabled={isExtracting || isAnalyzing}
              >
                <RefreshCwIcon className="icon-xs" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                className="btn-ghost-sm btn-danger-ghost"
                onClick={onRemoveImage}
                disabled={isAnalyzing}
              >
                <TrashIcon className="icon-xs" />
                <span>Remove</span>
              </button>
            </div>
          </div>

          <div className="image-thumb-frame">
            <img src={previewUrl} alt={`Uploaded preview: ${fileName}`} className="image-thumb" />
          </div>

          {isExtracting && (
            <div className="ocr-progress-box" aria-live="polite">
              <div className="ocr-progress-head">
                <span className="ocr-status-text">
                  <span className="btn-spinner ocr-spinner" aria-hidden="true" />
                  <span>{statusText || 'Extracting text with Tesseract OCR...'}</span>
                </span>
                <strong>{progress}%</strong>
              </div>
              <div className="ocr-progress-track">
                <div className="ocr-progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {!isExtracting && hasRunOcr && !ocrError && (
            <div className="ocr-status-bar">
              <span className={isLowConfidence ? 'ocr-badge-warn' : 'ocr-badge-success'}>
                {isLowConfidence ? (
                  <AlertTriangleIcon className="icon-xs" />
                ) : (
                  <CheckCircleIcon className="icon-xs" />
                )}
                <span>{isLowConfidence ? 'Low Confidence OCR' : 'OCR Text Extracted'}</span>
              </span>
              {typeof ocrConfidence === 'number' && ocrConfidence > 0 && (
                <span className="ocr-conf-pill">OCR Confidence: {ocrConfidence}%</span>
              )}
              {engine && <span className="ocr-conf-pill">{engine}</span>}
              <button
                type="button"
                className="btn-link-sm"
                onClick={onRetryOcr}
                disabled={isAnalyzing}
              >
                Re-scan Image
              </button>
            </div>
          )}
        </div>
      )}

      {ocrError && (
        <div className="alert-banner alert-error alert-stack" role="alert">
          <div className="alert-row">
            <AlertTriangleIcon className="icon-sm" />
            <span>{ocrError}</span>
          </div>
          {canFallback && (
            <div className="alert-actions">
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={onFallbackBrowserOcr}
                disabled={isExtracting || isAnalyzing}
              >
                Use Improved Browser Fallback OCR
              </button>
            </div>
          )}
        </div>
      )}

      {!ocrError && qualityNote && (
        <div className="alert-banner alert-warning" role="status">
          <AlertTriangleIcon className="icon-sm" />
          <span>{qualityNote}</span>
        </div>
      )}

      {(previewUrl || extractedHeadline || extractedText) && (
        <div className="form-stack">
          <div className="field-group">
            <label htmlFor="ocr-headline" className="field-label">
              Extracted Headline <span className="field-optional">(editable before analysis)</span>
            </label>
            <input
              id="ocr-headline"
              type="text"
              className="text-input"
              placeholder={isExtracting ? 'Waiting for OCR extraction...' : 'Review or type headline from image...'}
              value={extractedHeadline}
              onChange={(e) => onExtractedHeadlineChange(e.target.value)}
              disabled={isExtracting || isAnalyzing}
              maxLength={280}
            />
          </div>

          <div className="field-group">
            <label htmlFor="ocr-body" className="field-label">
              Extracted Article Text <span className="field-optional">(edit typos if needed)</span>
            </label>
            <textarea
              id="ocr-body"
              className="text-area ocr-textarea"
              rows={5}
              placeholder={isExtracting ? 'Scanning image text...' : 'Extracted text will appear here. You can also edit or paste corrections...'}
              value={extractedText}
              onChange={(e) => onExtractedTextChange(e.target.value)}
              disabled={isExtracting || isAnalyzing}
            />
            <div className="textarea-meta">
              <span>{wordCount} extracted words</span>
              <span>{engine || 'EasyOCR (Python AI Service)'}</span>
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
              onClick={onRemoveImage}
              disabled={isAnalyzing}
            >
              Remove Image
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={onAnalyzeExtracted}
              disabled={isExtracting || isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  <span>Analyzing Extracted Text...</span>
                </>
              ) : (
                <>
                  <ScanSearchIcon className="icon-sm" />
                  <span>Analyze Extracted Text</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="mock-footnote">
        <SparklesIcon className="icon-xs" />
        <span>
          Python EasyOCR preprocesses contrast, sharpness, orientation &amp; thresholding; demo scoring evaluates text cues only and does not verify factual truth.
        </span>
      </div>
    </div>
  );
}

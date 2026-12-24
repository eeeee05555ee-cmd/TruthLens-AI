import React, { useState, useEffect, useRef } from 'react';
import LandingPage from './components/LandingPage';
import Header from './components/Header';
import StatsStrip from './components/StatsStrip';
import NewsInputCard from './components/NewsInputCard';
import AnalysisResultCard from './components/AnalysisResultCard';
import HistoryPanel from './components/HistoryPanel';
import { INITIAL_HISTORY, analyzeNewsMock } from './utils/mockAnalyzer';
import {
  validateImageFile,
  extractTextFromImage,
  extractTextWithBrowserFallback,
  createSampleNewsScreenshot,
  isLikelyGarbageText,
} from './utils/ocrExtractor';
import { InfoIcon } from './components/Icons';

const HISTORY_STORAGE_KEY = 'truthlens_analysis_history_v1';

const INITIAL_IMAGE_STATE = {
  previewUrl: '',
  fileName: '',
  fileSize: 0,
  dimensions: null,
  isExtracting: false,
  progress: 0,
  statusText: '',
  ocrConfidence: null,
  ocrError: '',
  qualityNote: '',
  hasRunOcr: false,
  isLowConfidence: false,
  isUnreadable: false,
  canFallback: false,
  engine: '',
};

function formatCurrentTime() {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date());
}

function loadSavedHistory() {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return INITIAL_HISTORY;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_HISTORY;

    return parsed.map((item) => ({
      ...item,
      source: item.source === 'Image' ? 'Image' : 'Text',
    }));
  } catch {
    return INITIAL_HISTORY;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState('landing');
  const [detectionMode, setDetectionMode] = useState('text');

  // Text mode state
  const [headline, setHeadline] = useState('');
  const [articleText, setArticleText] = useState('');
  const [error, setError] = useState('');

  // Image OCR mode state
  const [imageState, setImageState] = useState(INITIAL_IMAGE_STATE);
  const [extractedHeadline, setExtractedHeadline] = useState('');
  const [extractedText, setExtractedText] = useState('');
  const [imageError, setImageError] = useState('');

  // Shared analysis & persisted history state
  const [history, setHistory] = useState(loadSavedHistory);
  const [activeResult, setActiveResult] = useState(() => {
    const initial = loadSavedHistory();
    return initial[0] || null;
  });
  const [selectedId, setSelectedId] = useState(() => {
    const initial = loadSavedHistory();
    return initial[0]?.id || null;
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [showGuide, setShowGuide] = useState(false);

  const timersRef = useRef([]);
  const resultSectionRef = useRef(null);
  const uploadedFileRef = useRef(null);
  const previewUrlRef = useRef('');
  const ocrJobIdRef = useRef(0);

  // Sync history to localStorage cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [history]);

  // Cleanup timers and object URLs on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  const revokeCurrentPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
  };

  const runMockAnalysis = ({
    targetHeadline,
    targetBody,
    source,
    imageName = '',
    ocrConfidence = null,
  }) => {
    clearScheduledTimers();
    setIsAnalyzing(true);
    setLoadingStage(0);

    if (window.innerWidth < 980 && resultSectionRef.current) {
      resultSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const t1 = setTimeout(() => setLoadingStage(1), 420);
    const t2 = setTimeout(() => setLoadingStage(2), 860);
    const t3 = setTimeout(() => {
      const analysis = analyzeNewsMock({
        headline: targetHeadline,
        text: targetBody,
      });

      const derivedHeadline =
        targetHeadline ||
        (targetBody.length > 80 ? `${targetBody.slice(0, 77)}...` : targetBody);

      const newEntry = {
        id: `hist-${Date.now()}`,
        source,
        imageName: source === 'Image' ? imageName : '',
        ocrConfidence: source === 'Image' ? ocrConfidence : null,
        timestamp: `Today, ${formatCurrentTime()}`,
        headline: derivedHeadline,
        text: targetBody || targetHeadline,
        category: source === 'Image' ? 'Image OCR Check' : 'User Submission',
        ...analysis,
      };

      setHistory((prev) => [newEntry, ...prev]);
      setActiveResult(newEntry);
      setSelectedId(newEntry.id);
      setIsAnalyzing(false);
    }, 1300);

    timersRef.current = [t1, t2, t3];
  };

  // Text Mode Handlers
  const handleHeadlineChange = (value) => {
    setHeadline(value);
    if (error) setError('');
  };

  const handleArticleTextChange = (value) => {
    setArticleText(value);
    if (error) setError('');
  };

  const handleSelectPreset = (sample) => {
    setHeadline(sample.headline);
    setArticleText(sample.text);
    setError('');
  };

  const handleClear = () => {
    setHeadline('');
    setArticleText('');
    setError('');
  };

  const handleAnalyzeText = () => {
    const trimmedHeadline = headline.trim();
    const trimmedBody = articleText.trim();
    const combined = `${trimmedHeadline} ${trimmedBody}`.trim();

    if (!combined) {
      setError('Please paste a news article or headline before clicking Analyze News.');
      return;
    }

    if (combined.length < 12) {
      setError('Please enter at least 12 characters so the analyzer has enough text to evaluate.');
      return;
    }

    setError('');
    runMockAnalysis({
      targetHeadline: trimmedHeadline,
      targetBody: trimmedBody,
      source: 'Text',
    });
  };

  // Image OCR Mode Handlers
  const runOcrPipeline = async (file, useBrowserFallback = false) => {
    const validationError = validateImageFile(file);
    if (validationError) {
      setImageState((prev) => ({
        ...prev,
        isExtracting: false,
        ocrError: validationError,
        canFallback: false,
      }));
      return;
    }

    const jobId = ocrJobIdRef.current + 1;
    ocrJobIdRef.current = jobId;

    const isSameFile = uploadedFileRef.current === file && previewUrlRef.current;
    let nextPreviewUrl = previewUrlRef.current;
    if (!isSameFile) {
      revokeCurrentPreview();
      nextPreviewUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextPreviewUrl;
      uploadedFileRef.current = file;
    }

    setImageError('');
    setExtractedHeadline('');
    setExtractedText('');
    setImageState({
      previewUrl: nextPreviewUrl,
      fileName: file.name,
      fileSize: file.size,
      dimensions: null,
      isExtracting: true,
      progress: 4,
      statusText: useBrowserFallback
        ? 'Preparing offline browser OCR...'
        : 'Sending image to Python EasyOCR service...',
      ocrConfidence: null,
      ocrError: '',
      qualityNote: '',
      hasRunOcr: false,
      isLowConfidence: false,
      isUnreadable: false,
      canFallback: false,
      engine: '',
    });

    try {
      const extractor = useBrowserFallback ? extractTextWithBrowserFallback : extractTextFromImage;
      const result = await extractor(file, ({ progress, statusText }) => {
        if (ocrJobIdRef.current !== jobId) return;
        setImageState((prev) => ({
          ...prev,
          progress,
          statusText,
        }));
      });

      if (ocrJobIdRef.current !== jobId) return;

      setExtractedHeadline(result.headline || '');
      setExtractedText(result.articleText || '');
      setImageState((prev) => ({
        ...prev,
        dimensions: result.dimensions || null,
        isExtracting: false,
        progress: 100,
        statusText: 'OCR extraction complete',
        ocrConfidence: result.ocrConfidence,
        ocrError: result.isUnreadable ? result.qualityNote : '',
        qualityNote: result.isUnreadable ? '' : result.qualityNote || '',
        hasRunOcr: true,
        isLowConfidence: Boolean(result.isLowConfidence),
        isUnreadable: Boolean(result.isUnreadable),
        canFallback: false,
        engine: result.engine || '',
      }));
    } catch (err) {
      if (ocrJobIdRef.current !== jobId) return;
      setImageState((prev) => ({
        ...prev,
        isExtracting: false,
        progress: 0,
        statusText: '',
        ocrError: err?.message || 'Unable to read text from this image.',
        hasRunOcr: false,
        isLowConfidence: false,
        isUnreadable: true,
        canFallback: err?.code === 'PYTHON_OCR_UNAVAILABLE',
        engine: '',
      }));
    }
  };

  const startOcrOnFile = (file) => runOcrPipeline(file, false);

  const handleFallbackBrowserOcr = () => {
    if (uploadedFileRef.current) {
      runOcrPipeline(uploadedFileRef.current, true);
    }
  };

  const handleRunSampleImage = async (variant) => {
    try {
      const sampleFile = await createSampleNewsScreenshot(variant);
      await startOcrOnFile(sampleFile);
    } catch (err) {
      setImageState((prev) => ({
        ...prev,
        ocrError: err?.message || 'Could not generate sample screenshot.',
      }));
    }
  };

  const handleRetryOcr = () => {
    if (uploadedFileRef.current) {
      startOcrOnFile(uploadedFileRef.current);
    }
  };

  const handleRemoveImage = () => {
    ocrJobIdRef.current += 1;
    uploadedFileRef.current = null;
    revokeCurrentPreview();
    setImageState(INITIAL_IMAGE_STATE);
    setExtractedHeadline('');
    setExtractedText('');
    setImageError('');
  };

  const handleAnalyzeExtracted = () => {
    const trimmedHeadline = extractedHeadline.trim();
    const trimmedBody = extractedText.trim();
    const combined = `${trimmedHeadline} ${trimmedBody}`.trim();

    if (!combined) {
      setImageError(
        'No text is available to analyze. Upload a clearer image or enter the headline/text manually above.'
      );
      return;
    }

    if (combined.length < 12) {
      setImageError(
        'Extracted text is too short (fewer than 12 characters). Please edit or expand the text before analyzing.'
      );
      return;
    }

    if (isLikelyGarbageText(combined)) {
      setImageError(
        'Extracted text appears corrupted or unreadable (contains symbol noise or fragmented characters). Please edit the extracted fields cleanly before sending to the analyzer.'
      );
      return;
    }

    setImageError('');
    runMockAnalysis({
      targetHeadline: trimmedHeadline,
      targetBody: trimmedBody,
      source: 'Image',
      imageName: imageState.fileName,
      ocrConfidence: imageState.ocrConfidence,
    });
  };

  // History & Navigation Handlers
  const handleSelectHistory = (item) => {
    if (isAnalyzing) return;
    setActiveResult(item);
    setSelectedId(item.id);

    if (window.innerWidth < 980 && resultSectionRef.current) {
      resultSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDeleteHistory = (id) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (selectedId === id) {
        setActiveResult(next[0] || null);
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });
  };

  const handleResetSamples = () => {
    setHistory(INITIAL_HISTORY);
    setActiveResult(INITIAL_HISTORY[0]);
    setSelectedId(INITIAL_HISTORY[0].id);
  };

  const handleLoadIntoEditor = (entry) => {
    if (entry.source === 'Image') {
      setDetectionMode('image');
      setExtractedHeadline(entry.headline || '');
      setExtractedText(entry.text || '');
      setImageError('');
    } else {
      setDetectionMode('text');
      setHeadline(entry.headline || '');
      setArticleText(entry.text || '');
      setError('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDashboard = (mode = 'text') => {
    setDetectionMode(mode === 'image' ? 'image' : 'text');
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleGoHome = () => {
    setActiveView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (activeView === 'landing') {
    return (
      <LandingPage
        onStartVerifying={handleOpenDashboard}
        totalHistoryCount={history.length}
      />
    );
  }

  return (
    <div className="app-shell">
      <div className="bg-glow bg-glow-1" aria-hidden="true" />
      <div className="bg-glow bg-glow-2" aria-hidden="true" />

      <Header
        showGuide={showGuide}
        onToggleGuide={() => setShowGuide((v) => !v)}
        onGoHome={handleGoHome}
        totalCount={history.length}
      />

      <main className="main-container">
        {showGuide && (
          <section className="card guide-banner animate-reveal" aria-label="Temporary mock guide">
            <div className="guide-content">
              <div className="guide-title-row">
                <InfoIcon className="icon-sm text-cyan" />
                <h2>Frontend-Only Demo Mode (Text + Browser OCR)</h2>
              </div>
              <p>
                This dashboard runs completely in your browser using React state and{' '}
                <code>localStorage</code>. In <strong>Image Detection</strong> mode,{' '}
                <code>Tesseract.js</code> extracts text from screenshots locally in your browser.
                Both modes then run a temporary heuristic scorer (
                <code>src/utils/mockAnalyzer.js</code>) for demo classification (<code>REAL</code>{' '}
                or <code>FAKE</code>) — OCR alone never verifies whether a story is true.
              </p>
            </div>
          </section>
        )}

        <section className="hero-intro">
          <div>
            <h2 className="page-title">Misinformation Analysis Dashboard</h2>
            <p className="page-subtitle">
              Verify pasted news text or upload screenshots and newspaper clippings for browser OCR
              extraction, confidence breakdowns, and local analysis history.
            </p>
          </div>
        </section>

        <StatsStrip history={history} />

        <div className="workspace-grid">
          <NewsInputCard
            detectionMode={detectionMode}
            onModeChange={(mode) => {
              setDetectionMode(mode);
              setError('');
              setImageError('');
            }}
            headline={headline}
            articleText={articleText}
            onHeadlineChange={handleHeadlineChange}
            onArticleTextChange={handleArticleTextChange}
            onAnalyze={handleAnalyzeText}
            onClear={handleClear}
            onSelectPreset={handleSelectPreset}
            isAnalyzing={isAnalyzing}
            error={error}
            imageState={imageState}
            extractedHeadline={extractedHeadline}
            extractedText={extractedText}
            onExtractedHeadlineChange={(val) => {
              setExtractedHeadline(val);
              if (imageError) setImageError('');
            }}
            onExtractedTextChange={(val) => {
              setExtractedText(val);
              if (imageError) setImageError('');
            }}
            onImageFileSelected={startOcrOnFile}
            onRemoveImage={handleRemoveImage}
            onRunSampleImage={handleRunSampleImage}
            onRetryOcr={handleRetryOcr}
            onFallbackBrowserOcr={handleFallbackBrowserOcr}
            onAnalyzeExtracted={handleAnalyzeExtracted}
            imageError={imageError}
          />

          <div ref={resultSectionRef} className="result-column">
            <AnalysisResultCard
              result={activeResult}
              isAnalyzing={isAnalyzing}
              loadingStage={loadingStage}
              onLoadIntoEditor={handleLoadIntoEditor}
            />
          </div>
        </div>

        <HistoryPanel
          history={history}
          selectedId={selectedId}
          onSelect={handleSelectHistory}
          onDelete={handleDeleteHistory}
          onResetSamples={handleResetSamples}
        />
      </main>
    </div>
  );
}

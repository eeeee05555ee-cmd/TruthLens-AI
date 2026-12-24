import React from 'react';
import { ShieldCheckIcon, InfoIcon, HomeIcon } from './Icons';

export default function Header({ showGuide, onToggleGuide, onGoHome, totalCount }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          type="button"
          className="brand brand-btn"
          onClick={onGoHome}
          title="Return to TruthLens AI home"
        >
          <div className="brand-logo" aria-hidden="true">
            <ShieldCheckIcon className="icon-lg" />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">TruthLens AI</h1>
              <span className="demo-pill">Frontend Demo Mock</span>
            </div>
            <p className="brand-subtitle">AI Fake News Detection Workspace</p>
          </div>
        </button>

        <div className="topbar-actions">
          <div className="session-pill" title="Analyses stored in current React session">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{totalCount} Analyses in Session</span>
          </div>
          <button
            type="button"
            className="btn-ghost"
            onClick={onGoHome}
          >
            <HomeIcon className="icon-sm" />
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`btn-ghost ${showGuide ? 'is-active' : ''}`}
            onClick={onToggleGuide}
            aria-expanded={showGuide}
          >
            <InfoIcon className="icon-sm" />
            <span>{showGuide ? 'Hide Info' : 'How Mock Works'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

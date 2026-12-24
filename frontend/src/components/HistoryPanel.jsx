import React, { useState } from 'react';
import {
  HistoryIcon,
  SearchIcon,
  TrashIcon,
  RotateCcwIcon,
  FileTextIcon,
  ImageIcon,
} from './Icons';

export default function HistoryPanel({
  history,
  selectedId,
  onSelect,
  onDelete,
  onResetSamples,
}) {
  const [filter, setFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const filteredHistory = history.filter((item) => {
    const itemSource = item.source || 'Text';
    const matchesFilter = filter === 'ALL' || item.classification === filter;
    const matchesSource = sourceFilter === 'ALL' || itemSource === sourceFilter;
    const searchLower = query.trim().toLowerCase();
    const matchesSearch =
      !searchLower ||
      (item.headline || '').toLowerCase().includes(searchLower) ||
      (item.text || '').toLowerCase().includes(searchLower) ||
      (item.imageName || '').toLowerCase().includes(searchLower);
    return matchesFilter && matchesSource && matchesSearch;
  });

  return (
    <aside className="card history-card" aria-labelledby="history-heading">
      <div className="history-header">
        <div className="history-title-group">
          <div className="eyebrow">
            <HistoryIcon className="icon-xs" />
            <span>Saved in Browser</span>
          </div>
          <h2 id="history-heading" className="card-title">
            Analysis History
          </h2>
        </div>

        <button
          type="button"
          className="btn-ghost-sm"
          onClick={onResetSamples}
          title="Restore default sample history entries"
        >
          <RotateCcwIcon className="icon-xs" />
          <span>Reset Samples</span>
        </button>
      </div>

      <div className="history-controls">
        <div className="search-box">
          <SearchIcon className="icon-xs search-icon" />
          <input
            type="search"
            className="search-input"
            placeholder="Search headlines, extracted text, or file..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search analysis history"
          />
        </div>

        <div className="history-filter-group">
          <div className="filter-tabs" role="tablist" aria-label="Filter history by source">
            {[
              { id: 'ALL', label: 'All Sources' },
              { id: 'Text', label: 'Text' },
              { id: 'Image', label: 'Image' },
            ].map((src) => (
              <button
                key={src.id}
                type="button"
                role="tab"
                aria-selected={sourceFilter === src.id}
                className={`filter-tab ${sourceFilter === src.id ? 'is-active' : ''}`}
                onClick={() => setSourceFilter(src.id)}
              >
                {src.label}
              </button>
            ))}
          </div>

          <div className="filter-tabs" role="tablist" aria-label="Filter history by classification">
            {['ALL', 'REAL', 'FAKE'].map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={filter === tab}
                className={`filter-tab ${filter === tab ? 'is-active' : ''}`}
                onClick={() => setFilter(tab)}
              >
                {tab === 'ALL' ? `All (${history.length})` : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="history-list">
        {filteredHistory.length === 0 ? (
          <div className="history-empty">
            <p>No matching analyses found.</p>
          </div>
        ) : (
          filteredHistory.map((item) => {
            const isReal = item.classification === 'REAL';
            const itemSource = item.source || 'Text';
            const isFromImage = itemSource === 'Image';
            const isSelected = item.id === selectedId;
            const displayTitle =
              item.headline ||
              item.text.slice(0, 72) + (item.text.length > 72 ? '...' : '');

            return (
              <div
                key={item.id}
                className={`history-item ${isSelected ? 'is-selected' : ''}`}
              >
                <button
                  type="button"
                  className="history-item-btn"
                  onClick={() => onSelect(item)}
                >
                  <div className="history-item-top">
                    <div className="history-badges">
                      <span className={`mini-badge ${isReal ? 'badge-real' : 'badge-fake'}`}>
                        {item.classification} • {item.confidence}%
                      </span>
                      <span
                        className={`source-badge ${
                          isFromImage ? 'source-image' : 'source-text'
                        }`}
                      >
                        {isFromImage ? (
                          <ImageIcon className="icon-xs" />
                        ) : (
                          <FileTextIcon className="icon-xs" />
                        )}
                        <span>{itemSource}</span>
                      </span>
                    </div>
                    <span className="history-time">{item.timestamp}</span>
                  </div>
                  <h3 className="history-item-title">{displayTitle}</h3>
                  <p className="history-item-snippet">
                    {item.text.slice(0, 105)}
                    {item.text.length > 105 ? '...' : ''}
                  </p>
                </button>

                <button
                  type="button"
                  className="history-delete-btn"
                  onClick={() => onDelete(item.id)}
                  title="Remove from history"
                  aria-label={`Delete ${displayTitle}`}
                >
                  <TrashIcon className="icon-xs" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}

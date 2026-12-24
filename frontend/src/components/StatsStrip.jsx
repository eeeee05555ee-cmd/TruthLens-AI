import React from 'react';
import { ActivityIcon, CheckCircleIcon, AlertTriangleIcon, SparklesIcon } from './Icons';

export default function StatsStrip({ history }) {
  const total = history.length;
  const realCount = history.filter((item) => item.classification === 'REAL').length;
  const fakeCount = history.filter((item) => item.classification === 'FAKE').length;
  const avgConfidence =
    total > 0
      ? Math.round(history.reduce((sum, item) => sum + item.confidence, 0) / total)
      : 0;

  const realPct = total > 0 ? Math.round((realCount / total) * 100) : 0;
  const fakePct = total > 0 ? 100 - realPct : 0;

  return (
    <section className="stats-grid" aria-label="Session summary statistics">
      <article className="stat-card">
        <div className="stat-head">
          <span className="stat-label">Total Analyzed</span>
          <span className="stat-icon stat-icon-indigo">
            <ActivityIcon className="icon-sm" />
          </span>
        </div>
        <div className="stat-value">{total}</div>
        <p className="stat-foot">Session history entries</p>
      </article>

      <article className="stat-card">
        <div className="stat-head">
          <span className="stat-label">Classified REAL</span>
          <span className="stat-icon stat-icon-real">
            <CheckCircleIcon className="icon-sm" />
          </span>
        </div>
        <div className="stat-value text-real">{realCount}</div>
        <div className="mini-bar" aria-hidden="true">
          <div className="mini-bar-fill fill-real" style={{ width: `${realPct}%` }} />
        </div>
        <p className="stat-foot">{realPct}% of analyzed items</p>
      </article>

      <article className="stat-card">
        <div className="stat-head">
          <span className="stat-label">Classified FAKE</span>
          <span className="stat-icon stat-icon-fake">
            <AlertTriangleIcon className="icon-sm" />
          </span>
        </div>
        <div className="stat-value text-fake">{fakeCount}</div>
        <div className="mini-bar" aria-hidden="true">
          <div className="mini-bar-fill fill-fake" style={{ width: `${fakePct}%` }} />
        </div>
        <p className="stat-foot">{fakePct}% of analyzed items</p>
      </article>

      <article className="stat-card">
        <div className="stat-head">
          <span className="stat-label">Avg. Confidence</span>
          <span className="stat-icon stat-icon-cyan">
            <SparklesIcon className="icon-sm" />
          </span>
        </div>
        <div className="stat-value">{avgConfidence}%</div>
        <p className="stat-foot">Mock heuristic confidence</p>
      </article>
    </section>
  );
}

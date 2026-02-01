import React from 'react'
import './InsightsPanel.css'

interface InsightsPanelProps {
  insights: {
    clarity_loss: {
      detected: boolean
      date?: string
      confidence?: number
      indicator?: string
    }
    technical_debt_origins: Array<{
      path: string
      debt_score: number
    }>
    avoided_files: Array<{
      path: string
      avoidance_score: number
    }>
    summary: {
      total_commits: number
      total_files: number
      timeline_points: number
    }
  }
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({ insights }) => {
  return (
    <div className="insights-panel">
      <div className="insight-card">
        <h3>📊 Summary</h3>
        <div className="stat">
          <span className="stat-label">Total Commits:</span>
          <span className="stat-value">{insights.summary.total_commits.toLocaleString()}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Files Analyzed:</span>
          <span className="stat-value">{insights.summary.total_files.toLocaleString()}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Timeline Points:</span>
          <span className="stat-value">{insights.summary.timeline_points}</span>
        </div>
      </div>

      {insights.clarity_loss.detected && (
        <div className="insight-card alert">
          <h3>⚠️ Clarity Loss</h3>
          <p className="insight-text">
            <strong>When:</strong> {insights.clarity_loss.date}<br />
            <strong>Confidence:</strong> {(insights.clarity_loss.confidence! * 100).toFixed(0)}%<br />
            <strong>Why:</strong> {insights.clarity_loss.indicator}
          </p>
        </div>
      )}

      <div className="insight-card">
        <h3>💔 Technical Debt</h3>
        <p className="insight-text">
          Found <strong>{insights.technical_debt_origins.length}</strong> files with growing complexity
          but decreasing attention. These are likely sources of technical debt.
        </p>
        <div className="top-items">
          {insights.technical_debt_origins.slice(0, 3).map((file, idx) => (
            <div key={idx} className="top-item">
              <span className="rank">#{idx + 1}</span>
              <span className="item-name">{file.path.split('/').pop()}</span>
              <span className="item-score">{file.debt_score.toFixed(1)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="insight-card">
        <h3>🚫 Avoided Files</h3>
        <p className="insight-text">
          <strong>{insights.avoided_files.length}</strong> files show signs of being avoided:
          high historical activity but long time since last modification.
        </p>
        <div className="top-items">
          {insights.avoided_files.slice(0, 3).map((file, idx) => (
            <div key={idx} className="top-item">
              <span className="rank">#{idx + 1}</span>
              <span className="item-name">{file.path.split('/').pop()}</span>
              <span className="item-score">{file.avoidance_score.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

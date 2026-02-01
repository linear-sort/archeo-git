import React from 'react'
import './FileHeatmap.css'

interface FileHeatmapProps {
  debtFiles: Array<{
    path: string
    debt_score: number
    complexity_growth: number
    attention_decay: number
  }>
  avoidedFiles: Array<{
    path: string
    avoidance_score: number
    days_since_modification: number
    historical_activity: number
  }>
}

export const FileHeatmap: React.FC<FileHeatmapProps> = ({ debtFiles, avoidedFiles }) => {
  const getHeatColor = (score: number, maxScore: number) => {
    const intensity = Math.min(score / maxScore, 1)
    const red = Math.floor(255 * intensity)
    const blue = Math.floor(255 * (1 - intensity))
    return `rgb(${red}, 100, ${blue})`
  }

  const maxDebtScore = Math.max(...debtFiles.map(f => f.debt_score), 1)
  const maxAvoidanceScore = Math.max(...avoidedFiles.map(f => f.avoidance_score), 1)

  return (
    <div className="heatmap-container">
      <div className="heatmap-section">
        <h3>💔 Technical Debt Origins</h3>
        <div className="file-list">
          {debtFiles.slice(0, 10).map((file, idx) => (
            <div 
              key={idx}
              className="file-item"
              style={{ 
                backgroundColor: getHeatColor(file.debt_score, maxDebtScore),
                color: file.debt_score > maxDebtScore * 0.5 ? 'white' : 'black'
              }}
            >
              <div className="file-path">{file.path}</div>
              <div className="file-metrics">
                <span>Debt: {file.debt_score.toFixed(1)}</span>
                <span>Growth: {file.complexity_growth.toFixed(2)}</span>
                <span>Decay: {(file.attention_decay * 100).toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="heatmap-section">
        <h3>🚫 Avoided Files</h3>
        <div className="file-list">
          {avoidedFiles.slice(0, 10).map((file, idx) => (
            <div 
              key={idx}
              className="file-item"
              style={{ 
                backgroundColor: getHeatColor(file.avoidance_score, maxAvoidanceScore),
                color: file.avoidance_score > maxAvoidanceScore * 0.5 ? 'white' : 'black'
              }}
            >
              <div className="file-path">{file.path}</div>
              <div className="file-metrics">
                <span>Avoidance: {file.avoidance_score.toFixed(2)}</span>
                <span>Days since mod: {file.days_since_modification}</span>
                <span>Activity: {file.historical_activity.toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

import React, { useState, useEffect } from 'react'
import { ConfidenceDecayChart } from './components/ConfidenceDecayChart'
import { TimelineView } from './components/TimelineView'
import { FileHeatmap } from './components/FileHeatmap'
import { InsightsPanel } from './components/InsightsPanel'
import './App.css'

interface Insights {
  confidence_decay: Array<{
    date: string
    confidence: number
    entropy_ratio: number
    churn_score: number
    merge_ratio: number
  }>
  clarity_loss: {
    detected: boolean
    date?: string
    confidence?: number
    indicator?: string
  }
  technical_debt_origins: Array<{
    path: string
    debt_score: number
    complexity_growth: number
    attention_decay: number
  }>
  avoided_files: Array<{
    path: string
    avoidance_score: number
    days_since_modification: number
    historical_activity: number
  }>
}

function App() {
  const [insights, setInsights] = useState<Insights | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadSampleData = () => {
    setLoading(true)
    setError(null)
    
    // In a real app, this would fetch from an API
    // For now, we'll use sample data structure
    setTimeout(() => {
      try {
        // Try to load from public/data/insights.json
        fetch('/data/insights.json')
          .then(res => res.json())
          .then(data => {
            setInsights(data)
            setLoading(false)
          })
          .catch(() => {
            setError('No data file found. Please run the analysis pipeline first.')
            setLoading(false)
          })
      } catch (e) {
        setError('Failed to load insights data')
        setLoading(false)
      }
    }, 100)
  }

  useEffect(() => {
    loadSampleData()
  }, [])

  if (loading) {
    return (
      <div className="app">
        <div className="loading">Loading archaeological data...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app">
        <div className="error">
          <h2>⚠️ {error}</h2>
          <p>Make sure you've run:</p>
          <code>
            ./rust-analyzer/target/release/git-analyzer /path/to/repo &gt; data/git-history.json<br />
            python python-analyzer/analyze.py data/git-history.json &gt; data/insights.json
          </code>
        </div>
      </div>
    )
  }

  if (!insights) {
    return (
      <div className="app">
        <div className="welcome">
          <h1>🧪 Codebase Archaeology Tool</h1>
          <p>Digital anthropology for your Git repository</p>
          <button onClick={loadSampleData}>Load Analysis</button>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🧪 Codebase Archaeology</h1>
        <p className="subtitle">Discover when clarity was lost, where debt began, and what files are avoided</p>
      </header>

      <div className="dashboard">
        <div className="main-content">
          <section className="chart-section">
            <h2>📊 Confidence Decay Over Time</h2>
            <ConfidenceDecayChart data={insights.confidence_decay} />
          </section>

          <section className="chart-section">
            <h2>📅 Timeline Analysis</h2>
            <TimelineView insights={insights} />
          </section>

          <section className="chart-section">
            <h2>🔥 File Heatmap</h2>
            <FileHeatmap 
              debtFiles={insights.technical_debt_origins}
              avoidedFiles={insights.avoided_files}
            />
          </section>
        </div>

        <aside className="sidebar">
          <InsightsPanel insights={insights} />
        </aside>
      </div>
    </div>
  )
}

export default App

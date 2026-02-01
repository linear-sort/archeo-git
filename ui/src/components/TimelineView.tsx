import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'

interface TimelineViewProps {
  insights: {
    confidence_decay: Array<{ date: string; confidence: number }>
    clarity_loss: {
      detected: boolean
      date?: string
      confidence?: number
      indicator?: string
    }
  }
}

export const TimelineView: React.FC<TimelineViewProps> = ({ insights }) => {
  const chartData = insights.confidence_decay.map(point => ({
    date: format(parseISO(point.date), 'MMM yyyy'),
    confidence: (point.confidence * 100).toFixed(1),
  }))

  const clarityLossDate = insights.clarity_loss.detected && insights.clarity_loss.date
    ? format(parseISO(insights.clarity_loss.date), 'MMM yyyy')
    : null

  return (
    <div>
      {insights.clarity_loss.detected && (
        <div className="clarity-loss-alert" style={{
          background: 'linear-gradient(135deg, #fff 0%, #fef5ff 100%)',
          borderLeft: '4px solid #f093fb',
          padding: '1rem',
          borderRadius: '8px',
          marginBottom: '1rem'
        }}>
          <h3>⚠️ Clarity Loss Detected</h3>
          <p>
            <strong>Date:</strong> {clarityLossDate}<br />
            <strong>Confidence:</strong> {(insights.clarity_loss.confidence! * 100).toFixed(0)}%<br />
            <strong>Indicator:</strong> {insights.clarity_loss.indicator}
          </p>
        </div>
      )}
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            dataKey="date" 
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis 
            label={{ value: 'Confidence %', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip />
          <Bar dataKey="confidence" fill="#667eea" name="Confidence" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { format, parseISO } from 'date-fns'

interface ConfidenceDecayChartProps {
  data: Array<{
    date: string
    confidence: number
    entropy_ratio: number
    churn_score: number
    merge_ratio: number
  }>
}

export const ConfidenceDecayChart: React.FC<ConfidenceDecayChartProps> = ({ data }) => {
  const chartData = data.map(point => ({
    date: format(parseISO(point.date), 'MMM yyyy'),
    confidence: (point.confidence * 100).toFixed(1),
    entropy: (point.entropy_ratio * 100).toFixed(1),
    churn: (point.churn_score * 100).toFixed(1),
    merges: (point.merge_ratio * 100).toFixed(1),
  }))

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="date" 
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis 
          label={{ value: 'Percentage', angle: -90, position: 'insideLeft' }}
        />
        <Tooltip />
        <Legend />
        <Line 
          type="monotone" 
          dataKey="confidence" 
          stroke="#667eea" 
          strokeWidth={3}
          name="Confidence %"
          dot={{ r: 4 }}
        />
        <Line 
          type="monotone" 
          dataKey="entropy" 
          stroke="#f093fb" 
          strokeWidth={2}
          name="Entropy %"
          dot={{ r: 3 }}
        />
        <Line 
          type="monotone" 
          dataKey="churn" 
          stroke="#4facfe" 
          strokeWidth={2}
          name="Churn %"
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

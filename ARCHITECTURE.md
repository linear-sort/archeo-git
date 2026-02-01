# Architecture Overview

## Component Breakdown

### 🦀 Rust Analyzer (`rust-analyzer/`)

**Purpose**: Fast git history parsing and diff analysis

**Key Features**:
- Parses entire git history using `git2` crate
- Calculates commit metrics (entropy, churn, file changes)
- Tracks file-level complexity trends
- Groups commits by month for timeline analysis

**Output**: `git-history.json` with:
- All commits with metrics
- File-level statistics
- Timeline aggregation

### 🐍 Python Analyzer (`python-analyzer/`)

**Purpose**: Trend detection and heuristic analysis

**Key Features**:
- **Confidence Decay**: Spicy metric combining entropy, churn, and merge patterns
- **Clarity Loss Detection**: Finds inflection points in codebase evolution
- **Technical Debt Origins**: Identifies files with growing complexity but decreasing attention
- **Avoided Files**: Detects files with high historical activity but recent neglect

**Algorithms**:
- Uses `scipy` for peak detection in entropy changes
- Statistical analysis of complexity trends
- Time-based staleness calculations

**Output**: `insights.json` with all detected patterns

### ⚛️ TypeScript UI (`ui/`)

**Purpose**: Interactive visualization of archaeological findings

**Components**:
- `ConfidenceDecayChart`: Line chart showing confidence over time
- `TimelineView`: Bar chart with clarity loss markers
- `FileHeatmap`: Visual representation of debt and avoided files
- `InsightsPanel`: Summary cards with key findings

**Tech Stack**:
- React 18
- Recharts for visualizations
- Vite for build tooling
- date-fns for date formatting

## Data Flow

```
Git Repository
    ↓
[Rust Analyzer] → git-history.json
    ↓
[Python Analyzer] → insights.json
    ↓
[TypeScript UI] → Visualizations
```

## Metrics Explained

### Confidence Decay
Formula: `1 / (1 + entropy_ratio * 0.5 + churn_score * 0.3 + merge_ratio * 0.2)`

- Lower confidence = higher entropy, churn, or merge conflicts
- Tracks how "sure" the codebase evolution feels over time

### Clarity Loss
Detected when:
- Sudden spike in commit message entropy (>75th percentile)
- Sustained entropy increase (>30% over time)

### Technical Debt Score
`complexity_growth * attention_decay`

- Files with growing complexity but less frequent commits
- Indicates accumulating debt

### Avoidance Score
`historical_activity * staleness_ratio`

- Files that were once active but haven't been touched recently
- Suggests developers are avoiding these files

# 🧪 Codebase Archaeology Tool

**Digital anthropology for your Git repository**

Analyze your codebase to discover:
- 📉 When the project "lost clarity"
- 💔 Where technical debt emotionally started
- 🚫 Which files people avoid touching
- 📊 Confidence decay over time

## Architecture

- **Rust**: Git history parsing and diff crunching
- **Python**: Trend detection and heuristics
- **TypeScript**: Timeline and heatmap UI

## Quick Start

### Prerequisites
- Rust (latest stable)
- Python 3.9+
- Node.js 18+
- Git

### Setup

1. **Build Rust analyzer:**
   ```bash
   cd rust-analyzer
   cargo build --release
   ```

2. **Install Python dependencies:**
   ```bash
   cd python-analyzer
   pip install -r requirements.txt
   ```

3. **Install TypeScript dependencies:**
   ```bash
   cd ui
   npm install
   ```

### Usage

**Quick Start (Linux/Mac):**
```bash
chmod +x scripts/analyze.sh
./scripts/analyze.sh /path/to/repo
cd ui && npm run dev
```

**Quick Start (Windows):**
```powershell
.\scripts\analyze.ps1 C:\path\to\repo
cd ui
npm run dev
```

**Manual Steps:**

1. **Extract git data:**
   ```bash
   ./rust-analyzer/target/release/git-analyzer /path/to/repo > data/git-history.json
   ```

2. **Analyze trends:**
   ```bash
   python python-analyzer/analyze.py data/git-history.json > data/insights.json
   ```

3. **Start UI:**
   ```bash
   cd ui
   npm run dev
   ```

## Metrics

### Confidence Decay
Measures how commit messages, code complexity, and file churn patterns change over time to detect when clarity was lost.

### Technical Debt Indicators
- Increasing commit message entropy
- Growing file complexity without refactoring
- Files with decreasing commit frequency (avoidance)
- Rising merge conflict rates

## License

MIT

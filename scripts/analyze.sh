#!/bin/bash
# Quick analysis script for Codebase Archaeology

set -e

REPO_PATH="$1"

if [ -z "$REPO_PATH" ]; then
    echo "Usage: ./scripts/analyze.sh <path-to-git-repo>"
    exit 1
fi

if [ ! -d "$REPO_PATH/.git" ]; then
    echo "Error: $REPO_PATH is not a git repository"
    exit 1
fi

echo "🔍 Analyzing repository: $REPO_PATH"
echo ""

# Create data directory
mkdir -p data

# Step 1: Extract git history with Rust
echo "📊 Step 1/2: Extracting git history..."
if [ ! -f "rust-analyzer/target/release/git-analyzer" ]; then
    echo "Building Rust analyzer..."
    cd rust-analyzer
    cargo build --release
    cd ..
fi

./rust-analyzer/target/release/git-analyzer "$REPO_PATH" > data/git-history.json
echo "✓ Git history extracted"

# Step 2: Analyze trends with Python
echo "🧠 Step 2/2: Analyzing trends and detecting patterns..."
python python-analyzer/analyze.py data/git-history.json > data/insights.json
echo "✓ Analysis complete"

# Copy to UI public directory
cp data/insights.json ui/public/data/insights.json
echo "✓ Data copied to UI"

echo ""
echo "✅ Analysis complete! Start the UI with:"
echo "   cd ui && npm run dev"

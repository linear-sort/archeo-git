# PowerShell script for Windows
param(
    [Parameter(Mandatory=$true)]
    [string]$RepoPath
)

if (-not (Test-Path "$RepoPath\.git")) {
    Write-Host "Error: $RepoPath is not a git repository" -ForegroundColor Red
    exit 1
}

Write-Host "🔍 Analyzing repository: $RepoPath" -ForegroundColor Cyan
Write-Host ""

# Create data directory
New-Item -ItemType Directory -Force -Path "data" | Out-Null

# Step 1: Extract git history with Rust
Write-Host "📊 Step 1/2: Extracting git history..." -ForegroundColor Yellow
if (-not (Test-Path "rust-analyzer\target\release\git-analyzer.exe")) {
    Write-Host "Building Rust analyzer..." -ForegroundColor Yellow
    Set-Location rust-analyzer
    cargo build --release
    Set-Location ..
}

& ".\rust-analyzer\target\release\git-analyzer.exe" $RepoPath | Out-File -FilePath "data\git-history.json" -Encoding utf8
Write-Host "✓ Git history extracted" -ForegroundColor Green

# Step 2: Analyze trends with Python
Write-Host "🧠 Step 2/2: Analyzing trends and detecting patterns..." -ForegroundColor Yellow
python python-analyzer\analyze.py data\git-history.json | Out-File -FilePath "data\insights.json" -Encoding utf8
Write-Host "✓ Analysis complete" -ForegroundColor Green

# Copy to UI public directory
New-Item -ItemType Directory -Force -Path "ui\public\data" | Out-Null
Copy-Item "data\insights.json" "ui\public\data\insights.json"
Write-Host "✓ Data copied to UI" -ForegroundColor Green

Write-Host ""
Write-Host "✅ Analysis complete! Start the UI with:" -ForegroundColor Green
Write-Host "   cd ui && npm run dev" -ForegroundColor Cyan

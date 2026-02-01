#!/usr/bin/env python3
"""
Codebase Archaeology: Trend Detection & Heuristics
Analyzes git history data to detect clarity loss, technical debt, and file avoidance patterns.
"""

import json
import sys
from datetime import datetime
from typing import Dict, List, Tuple
import numpy as np
from scipy import stats
from scipy.signal import find_peaks
import pandas as pd


class CodebaseArchaeologist:
    """Detects patterns in codebase evolution"""
    
    def __init__(self, git_data: Dict):
        self.git_data = git_data
        self.commits = git_data.get('commits', [])
        self.files = git_data.get('files', [])
        self.timeline = git_data.get('timeline', [])
        
    def calculate_confidence_decay(self) -> List[Dict]:
        """
        Spicy metric: Confidence decay over time.
        Combines message entropy, code churn patterns, and refactoring signals.
        """
        if not self.timeline:
            return []
        
        decay_scores = []
        baseline_entropy = self.timeline[0]['avg_message_entropy'] if self.timeline else 0.1
        
        for i, point in enumerate(self.timeline):
            # Entropy increase = less structured messages = lower confidence
            entropy_ratio = point['avg_message_entropy'] / baseline_entropy if baseline_entropy > 0 else 1
            
            # High churn without clear purpose = uncertainty
            churn_score = min(point['avg_file_churn'] / 10.0, 1.0)  # Normalize
            
            # More merges = more coordination issues = lower confidence
            merge_ratio = point['merge_count'] / max(point['commit_count'], 1)
            
            # Confidence decays as entropy rises, churn increases, merges multiply
            confidence = 1.0 / (1.0 + entropy_ratio * 0.5 + churn_score * 0.3 + merge_ratio * 0.2)
            
            decay_scores.append({
                'date': point['date'],
                'confidence': max(0.0, min(1.0, confidence)),  # Clamp to [0, 1]
                'entropy_ratio': entropy_ratio,
                'churn_score': churn_score,
                'merge_ratio': merge_ratio,
            })
        
        return decay_scores
    
    def detect_clarity_loss(self) -> Dict:
        """
        Detects when the project "lost clarity"
        Looks for inflection points in message quality, commit patterns, and complexity
        """
        if len(self.timeline) < 3:
            return {'detected': False, 'reason': 'Insufficient data'}
        
        # Extract time series
        entropies = [p['avg_message_entropy'] for p in self.timeline]
        churns = [p['avg_file_churn'] for p in self.timeline]
        commits = [p['commit_count'] for p in self.timeline]
        
        # Find significant changes in entropy (sudden increase = clarity loss)
        entropy_changes = np.diff(entropies)
        if len(entropy_changes) > 0:
            # Find peaks in entropy change (sudden jumps)
            peaks, properties = find_peaks(entropy_changes, height=np.percentile(entropy_changes, 75))
            
            if len(peaks) > 0:
                # Get the first significant peak
                first_peak_idx = peaks[0]
                clarity_loss_date = self.timeline[first_peak_idx + 1]['date']
                
                return {
                    'detected': True,
                    'date': clarity_loss_date,
                    'confidence': 0.7,
                    'indicator': 'Sudden increase in commit message entropy',
                    'entropy_before': entropies[first_peak_idx],
                    'entropy_after': entropies[first_peak_idx + 1],
                }
        
        # Fallback: look for sustained entropy increase
        if len(entropies) > 6:
            first_half = np.mean(entropies[:len(entropies)//2])
            second_half = np.mean(entropies[len(entropies)//2:])
            
            if second_half > first_half * 1.3:  # 30% increase
                midpoint = len(self.timeline) // 2
                return {
                    'detected': True,
                    'date': self.timeline[midpoint]['date'],
                    'confidence': 0.6,
                    'indicator': 'Sustained increase in message entropy',
                    'entropy_before': first_half,
                    'entropy_after': second_half,
                }
        
        return {'detected': False, 'reason': 'No clear inflection point detected'}
    
    def detect_technical_debt_origin(self) -> List[Dict]:
        """
        Finds where technical debt "emotionally started"
        Looks for files with increasing complexity but decreasing attention
        """
        debt_files = []
        
        for file in self.files:
            if len(file['complexity_trend']) < 3:
                continue
            
            trend = np.array(file['complexity_trend'])
            
            # Calculate complexity growth rate
            if len(trend) > 1:
                complexity_growth = np.mean(np.diff(trend))
                
                # Calculate commit frequency decay
                time_span = len(trend)
                if time_span > 0:
                    recent_commits = file['total_commits'] // 2
                    early_commits = file['total_commits'] - recent_commits
                    
                    # If complexity grows but attention decreases = debt
                    if complexity_growth > 0 and recent_commits < early_commits * 0.7:
                        debt_score = complexity_growth * (early_commits - recent_commits)
                        
                        debt_files.append({
                            'path': file['path'],
                            'debt_score': float(debt_score),
                            'complexity_growth': float(complexity_growth),
                            'attention_decay': float((early_commits - recent_commits) / max(early_commits, 1)),
                            'last_modified': file['last_modified'],
                        })
        
        # Sort by debt score
        debt_files.sort(key=lambda x: x['debt_score'], reverse=True)
        return debt_files[:10]  # Top 10
    
    def detect_avoided_files(self) -> List[Dict]:
        """
        Finds files people avoid touching
        Files with high churn rate but low recent activity
        """
        avoided = []
        
        for file in self.files:
            if file['total_commits'] < 3:
                continue
            
            # Calculate time since last modification
            try:
                last_modified = datetime.fromisoformat(file['last_modified'].replace('Z', '+00:00'))
                first_modified = datetime.fromisoformat(file['first_modified'].replace('Z', '+00:00'))
                now = datetime.now(last_modified.tzinfo)
                
                total_days = (now - first_modified).days
                days_since_modification = (now - last_modified).days
                
                if total_days > 0:
                    # High historical churn but long time since last touch = avoided
                    activity_ratio = file['total_commits'] / total_days
                    staleness_ratio = days_since_modification / total_days
                    
                    if activity_ratio > 0.1 and staleness_ratio > 0.5:  # Was active, now stale
                        avoidance_score = activity_ratio * staleness_ratio
                        
                        avoided.append({
                            'path': file['path'],
                            'avoidance_score': float(avoidance_score),
                            'days_since_modification': days_since_modification,
                            'historical_activity': float(activity_ratio),
                            'staleness': float(staleness_ratio),
                            'total_commits': file['total_commits'],
                        })
            except (ValueError, AttributeError):
                continue
        
        avoided.sort(key=lambda x: x['avoidance_score'], reverse=True)
        return avoided[:20]  # Top 20
    
    def generate_insights(self) -> Dict:
        """Generate all insights"""
        confidence_decay = self.calculate_confidence_decay()
        clarity_loss = self.detect_clarity_loss()
        technical_debt = self.detect_technical_debt_origin()
        avoided_files = self.detect_avoided_files()
        
        return {
            'confidence_decay': confidence_decay,
            'clarity_loss': clarity_loss,
            'technical_debt_origins': technical_debt,
            'avoided_files': avoided_files,
            'summary': {
                'total_commits': len(self.commits),
                'total_files': len(self.files),
                'timeline_points': len(self.timeline),
            }
        }


def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze.py <git-history.json>", file=sys.stderr)
        sys.exit(1)
    
    input_file = sys.argv[1]
    
    try:
        with open(input_file, 'r') as f:
            git_data = json.load(f)
        
        archaeologist = CodebaseArchaeologist(git_data)
        insights = archaeologist.generate_insights()
        
        print(json.dumps(insights, indent=2))
        
    except FileNotFoundError:
        print(f"Error: File not found: {input_file}", file=sys.stderr)
        sys.exit(1)
    except json.JSONDecodeError as e:
        print(f"Error: Invalid JSON: {e}", file=sys.stderr)
        sys.exit(1)
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()

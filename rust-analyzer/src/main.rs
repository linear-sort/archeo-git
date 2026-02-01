use git2::{Repository, Commit, DiffOptions};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};

#[derive(Debug, Serialize, Deserialize)]
struct FileMetrics {
    path: String,
    total_commits: u32,
    total_changes: i32,
    last_modified: String,
    first_modified: String,
    complexity_trend: Vec<f64>,
    churn_rate: f64,
}

#[derive(Debug, Serialize, Deserialize)]
struct CommitMetrics {
    hash: String,
    author: String,
    date: String,
    message: String,
    message_length: usize,
    files_changed: usize,
    insertions: i32,
    deletions: i32,
    net_change: i32,
    message_entropy: f64,
    is_merge: bool,
}

#[derive(Debug, Serialize, Deserialize)]
struct RepoAnalysis {
    repo_path: String,
    total_commits: usize,
    total_files: usize,
    commits: Vec<CommitMetrics>,
    files: Vec<FileMetrics>,
    timeline: Vec<TimelinePoint>,
}

#[derive(Debug, Serialize, Deserialize)]
struct TimelinePoint {
    date: String,
    commit_count: usize,
    avg_message_entropy: f64,
    avg_file_churn: f64,
    merge_count: usize,
}

fn calculate_entropy(text: &str) -> f64 {
    if text.is_empty() {
        return 0.0;
    }
    
    let mut char_counts = HashMap::new();
    let total_chars = text.len() as f64;
    
    for ch in text.chars() {
        *char_counts.entry(ch).or_insert(0) += 1;
    }
    
    char_counts.values()
        .map(|&count| {
            let p = count as f64 / total_chars;
            -p * p.log2()
        })
        .sum()
}

fn analyze_commit(commit: &Commit, repo: &Repository) -> Result<CommitMetrics, git2::Error> {
    let hash = commit.id().to_string();
    let author = commit.author().name().unwrap_or("Unknown").to_string();
    let date = DateTime::<Utc>::from_timestamp(commit.time().seconds(), 0)
        .unwrap()
        .to_rfc3339();
    let message = commit.message().unwrap_or("").to_string();
    let message_length = message.len();
    let message_entropy = calculate_entropy(&message);
    
    let parent = commit.parent(0).ok();
    let mut diff_opts = DiffOptions::new();
    diff_opts.context_lines(0);
    diff_opts.ignore_whitespace(true);
    
    let mut files_changed = 0;
    let mut insertions = 0;
    let mut deletions = 0;
    let is_merge = commit.parent_count() > 1;
    
    if let Some(parent_commit) = parent {
        let parent_tree = parent_commit.tree()?;
        let commit_tree = commit.tree()?;
        
        let diff = repo.diff_tree_to_tree(
            Some(&parent_tree),
            Some(&commit_tree),
            Some(&mut diff_opts),
        )?;
        
        files_changed = diff.deltas().len();
        
        let stats = diff.stats()?;
        insertions = stats.insertions() as i32;
        deletions = stats.deletions() as i32;
    }
    
    Ok(CommitMetrics {
        hash,
        author,
        date,
        message,
        message_length,
        files_changed,
        insertions,
        deletions,
        net_change: insertions - deletions,
        message_entropy,
        is_merge,
    })
}

fn analyze_file_history(
    repo: &Repository,
    file_path: &str,
    all_commits: &[CommitMetrics],
) -> FileMetrics {
    let mut file_commits = 0;
    let mut total_changes = 0;
    let mut first_date = None;
    let mut last_date = None;
    let mut complexity_trend = Vec::new();
    
    // Walk through commits to find file changes
    let mut revwalk = repo.revwalk().unwrap();
    revwalk.push_head().unwrap();
    
    for commit_id in revwalk {
        if let Ok(oid) = commit_id {
            if let Ok(commit) = repo.find_commit(oid) {
                if let Ok(parent) = commit.parent(0) {
                    let parent_tree = parent.tree().ok();
                    let commit_tree = commit.tree().ok();
                    
                    if let (Some(pt), Some(ct)) = (parent_tree, commit_tree) {
                        let mut diff_opts = DiffOptions::new();
                        diff_opts.pathspec(file_path);
                        
                        if let Ok(diff) = repo.diff_tree_to_tree(Some(&pt), Some(&ct), Some(&mut diff_opts)) {
                            if diff.deltas().len() > 0 {
                                file_commits += 1;
                                
                                if let Ok(stats) = diff.stats() {
                                    let change = stats.insertions() as i32 - stats.deletions() as i32;
                                    total_changes += change;
                                    complexity_trend.push(change as f64);
                                }
                                
                                let date = DateTime::<Utc>::from_timestamp(commit.time().seconds(), 0)
                                    .unwrap()
                                    .to_rfc3339();
                                
                                if first_date.is_none() {
                                    first_date = Some(date.clone());
                                }
                                last_date = Some(date);
                            }
                        }
                    }
                }
            }
        }
    }
    
    let time_span_days = if let (Some(first), Some(last)) = (&first_date, &last_date) {
        let first_dt = DateTime::parse_from_rfc3339(first).unwrap();
        let last_dt = DateTime::parse_from_rfc3339(last).unwrap();
        let duration = last_dt.signed_duration_since(first_dt);
        duration.num_days().max(1) as f64
    } else {
        1.0
    };
    
    let churn_rate = if time_span_days > 0.0 {
        file_commits as f64 / time_span_days
    } else {
        0.0
    };
    
    FileMetrics {
        path: file_path.to_string(),
        total_commits: file_commits,
        total_changes,
        last_modified: last_date.unwrap_or_default(),
        first_modified: first_date.unwrap_or_default(),
        complexity_trend,
        churn_rate,
    }
}

fn analyze_repository(repo_path: &str) -> Result<RepoAnalysis, git2::Error> {
    let repo = Repository::open(repo_path)?;
    let mut revwalk = repo.revwalk()?;
    revwalk.push_head()?;
    revwalk.set_sorting(git2::Sort::TIME)?;
    
    let mut commits = Vec::new();
    let mut file_set = std::collections::HashSet::new();
    
    // Collect all commits and unique files
    for commit_id in revwalk {
        let oid = commit_id?;
        let commit = repo.find_commit(oid)?;
        
        let metrics = analyze_commit(&commit, &repo)?;
        
        // Track files from this commit
        if let Ok(parent) = commit.parent(0) {
            let parent_tree = parent.tree()?;
            let commit_tree = commit.tree()?;
            let mut diff_opts = DiffOptions::new();
            
            if let Ok(diff) = repo.diff_tree_to_tree(Some(&parent_tree), Some(&commit_tree), Some(&mut diff_opts)) {
                for delta in diff.deltas() {
                    if let Some(path) = delta.new_file().path() {
                        file_set.insert(path.to_string_lossy().to_string());
                    }
                    if let Some(path) = delta.old_file().path() {
                        file_set.insert(path.to_string_lossy().to_string());
                    }
                }
            }
        }
        
        commits.push(metrics);
    }
    
    // Analyze file histories (sample top 100 files by activity)
    let mut files = Vec::new();
    for file_path in file_set.iter().take(100) {
        let file_metrics = analyze_file_history(&repo, file_path, &commits);
        files.push(file_metrics);
    }
    
    // Build timeline (group by month)
    let mut timeline_map: HashMap<String, Vec<&CommitMetrics>> = HashMap::new();
    for commit in &commits {
        let date = DateTime::parse_from_rfc3339(&commit.date).unwrap();
        let month_key = format!("{}-{:02}", date.year(), date.month());
        timeline_map.entry(month_key).or_insert_with(Vec::new).push(commit);
    }
    
    let mut timeline: Vec<TimelinePoint> = timeline_map
        .into_iter()
        .map(|(date, month_commits)| {
            let avg_entropy = month_commits.iter().map(|c| c.message_entropy).sum::<f64>() 
                / month_commits.len() as f64;
            let avg_churn = month_commits.iter().map(|c| c.files_changed as f64).sum::<f64>() 
                / month_commits.len() as f64;
            let merge_count = month_commits.iter().filter(|c| c.is_merge).count();
            
            TimelinePoint {
                date,
                commit_count: month_commits.len(),
                avg_message_entropy: avg_entropy,
                avg_file_churn: avg_churn,
                merge_count,
            }
        })
        .collect();
    
    timeline.sort_by_key(|t| t.date.clone());
    
    Ok(RepoAnalysis {
        repo_path: repo_path.to_string(),
        total_commits: commits.len(),
        total_files: file_set.len(),
        commits,
        files,
        timeline,
    })
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("Usage: {} <repo-path>", args[0]);
        std::process::exit(1);
    }
    
    let repo_path = &args[1];
    
    match analyze_repository(repo_path) {
        Ok(analysis) => {
            println!("{}", serde_json::to_string_pretty(&analysis).unwrap());
        }
        Err(e) => {
            eprintln!("Error analyzing repository: {}", e);
            std::process::exit(1);
        }
    }
}

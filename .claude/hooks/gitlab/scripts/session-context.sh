#!/bin/bash
# SessionStart hook: Inject GitLab context at session start
# This script fetches project info, open issues, and open MRs
# to provide context without the LLM having to make API calls

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

# Check if we're in a git repository
if ! git rev-parse --git-dir >/dev/null 2>&1; then
    # Not a git repo, skip silently
    exit 0
fi

# Validate configuration
if ! validate_config 2>/dev/null; then
    # GitLab not configured for this repo, skip silently
    exit 0
fi

# Collect context
context=""

# Get project info
if project_json=$(get_project 2>/dev/null); then
    project_name=$(echo "$project_json" | jq -r '.name_with_namespace')
    project_url=$(echo "$project_json" | jq -r '.web_url')
    default_branch=$(echo "$project_json" | jq -r '.default_branch')

    context+="# GitLab Project Context

**Project**: ${project_name}
**URL**: ${project_url}
**Default Branch**: ${default_branch}

"
fi

# Get open issues (limit to 10 most recent)
if issues_json=$(list_issues opened "" 10 2>/dev/null); then
    issue_count=$(echo "$issues_json" | jq 'length')

    if [[ "$issue_count" -gt 0 ]]; then
        context+="## Open Issues (${issue_count} most recent)

"
        while IFS= read -r issue; do
            iid=$(echo "$issue" | jq -r '.iid')
            title=$(echo "$issue" | jq -r '.title')
            labels=$(echo "$issue" | jq -r '.labels | join(", ")')
            context+="- **#${iid}**: ${title}"
            if [[ -n "$labels" ]]; then
                context+=" [${labels}]"
            fi
            context+="
"
        done < <(echo "$issues_json" | jq -c '.[]')
        context+="
"
    fi
fi

# Get open merge requests (limit to 10 most recent)
if mrs_json=$(list_merge_requests opened 10 2>/dev/null); then
    mr_count=$(echo "$mrs_json" | jq 'length')

    if [[ "$mr_count" -gt 0 ]]; then
        context+="## Open Merge Requests (${mr_count} most recent)

"
        while IFS= read -r mr; do
            iid=$(echo "$mr" | jq -r '.iid')
            title=$(echo "$mr" | jq -r '.title')
            source=$(echo "$mr" | jq -r '.source_branch')
            target=$(echo "$mr" | jq -r '.target_branch')
            context+="- **!${iid}**: ${title} (${source} -> ${target})
"
        done < <(echo "$mrs_json" | jq -c '.[]')
        context+="
"
    fi
fi

# Get current branch info
current_branch=$(git branch --show-current 2>/dev/null || echo "")
if [[ -n "$current_branch" ]]; then
    context+="## Current Branch

\`${current_branch}\`
"
fi

# Output context if we collected any
if [[ -n "$context" ]]; then
    context+="
---
*GitLab context injected automatically. Use the GitLab helper scripts in .claude/hooks/gitlab/scripts/ for API operations.*
"
    jq -n --arg ctx "$context" '{
        hookSpecificOutput: {
            hookEventName: "SessionStart",
            additionalContext: $ctx
        }
    }'
fi

exit 0

#!/bin/bash
# UserPromptSubmit hook for WorkOnGitlabIssue skill
# Fetches issue details and branch strategy when skill is invoked
# Reads skill arguments from the prompt to extract issue IID

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

# Read hook input from stdin
INPUT=$(cat)

# Extract the prompt from the hook input
PROMPT=$(echo "$INPUT" | jq -r '.prompt // empty')

# Try to extract issue IID from the prompt
# Skills are invoked like: /work-on-gitlab-issue 123
# Or with full text: work on issue 123
IID=""

# Pattern 1: Just a number in the prompt (common case)
if [[ "$PROMPT" =~ ^[[:space:]]*([0-9]+)[[:space:]]*$ ]]; then
    IID="${BASH_REMATCH[1]}"
# Pattern 2: "issue #123" or "issue 123"
elif [[ "$PROMPT" =~ issue[[:space:]]*#?([0-9]+) ]]; then
    IID="${BASH_REMATCH[1]}"
# Pattern 3: "#123"
elif [[ "$PROMPT" =~ #([0-9]+) ]]; then
    IID="${BASH_REMATCH[1]}"
fi

if [[ -z "$IID" ]]; then
    # Can't extract IID, let the skill handle it
    exit 0
fi

# Validate configuration
if ! validate_config 2>/dev/null; then
    exit 0
fi

# Fetch issue details
if ! issue_json=$(get_issue "$IID" 2>/dev/null); then
    echo "Warning: Could not fetch issue #$IID" >&2
    exit 0
fi

# Calculate branch strategy
branch_strategy=$(determine_branch_strategy "$issue_json")

# Build context
context="# Issue #${IID} Context (Pre-fetched)

"
context+=$(format_issue_context "$issue_json")
context+="

## Branch Strategy

$(echo "$branch_strategy" | jq -r '"- **Case**: \(.case_type)
- **Issue Branch**: `\(.issue_branch)`
- **MR Target**: `\(.mr_target)`"')
"

# Check if issue has an associated epic
epic_iid=$(echo "$issue_json" | jq -r '.epic.iid // empty')
if [[ -n "$epic_iid" ]]; then
    if epic_json=$(get_epic "$epic_iid" 2>/dev/null); then
        epic_title=$(echo "$epic_json" | jq -r '.title')
        epic_desc=$(echo "$epic_json" | jq -r '.description // "No description"')
        context+="

## Parent Epic: &${epic_iid} - ${epic_title}

${epic_desc}
"
    fi
fi

# Check for existing MR
mr_iid=$(echo "$issue_json" | jq -r '.merge_requests_count // 0')
if [[ "$mr_iid" != "0" ]]; then
    context+="

**Note**: This issue has associated merge request(s).
"
fi

context+="
---
*Issue context pre-fetched by skill hook. GitLab scripts available in .claude/hooks/gitlab/scripts/*
"

# Output the context
jq -n --arg ctx "$context" '{
    hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: $ctx
    }
}'

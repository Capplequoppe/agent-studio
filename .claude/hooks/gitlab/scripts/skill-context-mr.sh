#!/bin/bash
# UserPromptSubmit hook for ReviewGitLabMergeRequest skill
# Fetches MR details and changes when skill is invoked

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

# Read hook input from stdin
INPUT=$(cat)

# Extract the prompt from the hook input
PROMPT=$(echo "$INPUT" | jq -r '.prompt // empty')

# Try to extract MR IID from the prompt
MR_IID=""

# Pattern 1: Just a number
if [[ "$PROMPT" =~ ^[[:space:]]*([0-9]+)[[:space:]]*$ ]]; then
    MR_IID="${BASH_REMATCH[1]}"
# Pattern 2: "MR !123" or "mr 123"
elif [[ "$PROMPT" =~ [Mm][Rr][[:space:]]*!?([0-9]+) ]]; then
    MR_IID="${BASH_REMATCH[1]}"
# Pattern 3: "!123"
elif [[ "$PROMPT" =~ !([0-9]+) ]]; then
    MR_IID="${BASH_REMATCH[1]}"
# Pattern 4: "merge request 123"
elif [[ "$PROMPT" =~ merge[[:space:]]*request[[:space:]]*#?([0-9]+) ]]; then
    MR_IID="${BASH_REMATCH[1]}"
fi

if [[ -z "$MR_IID" ]]; then
    exit 0
fi

# Validate configuration
if ! validate_config 2>/dev/null; then
    exit 0
fi

# Fetch MR details with changes
if ! mr_json=$(get_merge_request "$MR_IID" 2>/dev/null); then
    echo "Warning: Could not fetch MR !$MR_IID" >&2
    exit 0
fi

# Get changes
changes_json=$(get_mr_changes "$MR_IID" 2>/dev/null) || changes_json="{}"

# Build context
context="# Merge Request !${MR_IID} Context (Pre-fetched)

"
context+=$(format_mr_context "$mr_json")

# Add changed files
files_changed=$(echo "$changes_json" | jq -r '.changes[]?.new_path // empty' 2>/dev/null | wc -l)
if [[ "$files_changed" -gt 0 ]]; then
    context+="

## Changed Files (${files_changed} files)

"
    while IFS= read -r file; do
        context+="- \`${file}\`
"
    done < <(echo "$changes_json" | jq -r '.changes[]?.new_path // empty')
fi

# Add diff stats if available
additions=$(echo "$mr_json" | jq -r '.changes_count // "N/A"')
context+="

**Changes count**: ${additions}
"

# Check for related issue
closes_pattern=$(echo "$mr_json" | jq -r '.description // ""' | grep -oE '[Cc]loses? #[0-9]+' | head -1 || true)
if [[ -n "$closes_pattern" ]]; then
    context+="
**Related Issue**: ${closes_pattern}
"
fi

context+="
---
*MR context pre-fetched by skill hook. Use \`.claude/hooks/gitlab/scripts/add-mr-comment.sh\` to add review comments.*
"

jq -n --arg ctx "$context" '{
    hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: $ctx
    }
}'

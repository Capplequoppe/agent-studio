#!/bin/bash
# Create a GitLab issue
# Usage: create-issue.sh --title "Title" --description "Description" [options]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"

show_help() {
    cat <<EOF
Usage: create-issue.sh [options]

Create a new GitLab issue.

Options:
  --title=TITLE           Issue title (required)
  --description=DESC      Issue description
  --labels=LABELS         Comma-separated labels
  --milestone=ID          Milestone ID
  --assignee=ID           Assignee user ID
  --epic-iid=IID          Epic IID to associate with
  --confidential          Mark as confidential
  --help                  Show this help message

Examples:
  create-issue.sh --title="Fix bug" --description="Details here"
  create-issue.sh --title="New feature" --labels="enhancement,priority::high"
  create-issue.sh --title="Task" --epic-iid=5
EOF
}

# Parse arguments
TITLE=""
DESCRIPTION=""
LABELS=""
MILESTONE=""
ASSIGNEE=""
EPIC_IID=""
CONFIDENTIAL=false

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --title=*)
            TITLE="${arg#*=}"
            ;;
        --description=*)
            DESCRIPTION="${arg#*=}"
            ;;
        --labels=*)
            LABELS="${arg#*=}"
            ;;
        --milestone=*)
            MILESTONE="${arg#*=}"
            ;;
        --assignee=*)
            ASSIGNEE="${arg#*=}"
            ;;
        --epic-iid=*)
            EPIC_IID="${arg#*=}"
            ;;
        --confidential)
            CONFIDENTIAL=true
            ;;
        *)
            echo "Unknown option: $arg" >&2
            show_help >&2
            exit 1
            ;;
    esac
done

if [[ -z "$TITLE" ]]; then
    echo "Error: --title is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Build the request body
data=$(jq -n \
    --arg title "$TITLE" \
    --arg description "$DESCRIPTION" \
    --arg labels "$LABELS" \
    --arg milestone "$MILESTONE" \
    --arg assignee "$ASSIGNEE" \
    --argjson confidential "$CONFIDENTIAL" \
    '{
        title: $title,
        description: (if $description == "" then null else $description end),
        labels: (if $labels == "" then null else $labels end),
        milestone_id: (if $milestone == "" then null else ($milestone | tonumber) end),
        assignee_id: (if $assignee == "" then null else ($assignee | tonumber) end),
        confidential: $confidential
    } | with_entries(select(.value != null))'
)

# Create the issue
result=$(create_issue "$data")

# If epic IID was provided, associate the issue with the epic
if [[ -n "$EPIC_IID" ]]; then
    issue_id=$(echo "$result" | jq -r '.id')
    associate_issue_with_epic "$EPIC_IID" "$issue_id" >/dev/null 2>&1 || true
fi

# Output the result
echo "$result" | jq .

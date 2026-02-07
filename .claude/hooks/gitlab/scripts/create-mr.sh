#!/bin/bash
# Create a GitLab merge request
# Usage: create-mr.sh --source=branch --target=branch --title="Title" [options]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"

show_help() {
    cat <<EOF
Usage: create-mr.sh [options]

Create a new GitLab merge request.

Options:
  --source=BRANCH         Source branch (required)
  --target=BRANCH         Target branch (default: master)
  --title=TITLE           MR title (required)
  --description=DESC      MR description
  --labels=LABELS         Comma-separated labels
  --milestone=ID          Milestone ID
  --assignee=ID           Assignee user ID
  --remove-source         Remove source branch after merge
  --squash                Squash commits on merge
  --draft                 Create as draft MR
  --help                  Show this help message

Examples:
  create-mr.sh --source=feat/123-add-feature --target=master --title="Add feature"
  create-mr.sh --source=feat/123 --title="Fix bug" --description="Closes #123"
EOF
}

# Parse arguments
SOURCE=""
TARGET="master"
TITLE=""
DESCRIPTION=""
LABELS=""
MILESTONE=""
ASSIGNEE=""
REMOVE_SOURCE=false
SQUASH=false
DRAFT=false

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --source=*)
            SOURCE="${arg#*=}"
            ;;
        --target=*)
            TARGET="${arg#*=}"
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
        --remove-source)
            REMOVE_SOURCE=true
            ;;
        --squash)
            SQUASH=true
            ;;
        --draft)
            DRAFT=true
            ;;
        *)
            echo "Unknown option: $arg" >&2
            show_help >&2
            exit 1
            ;;
    esac
done

if [[ -z "$SOURCE" ]]; then
    echo "Error: --source is required" >&2
    show_help >&2
    exit 1
fi

if [[ -z "$TITLE" ]]; then
    echo "Error: --title is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Build the request body
data=$(jq -n \
    --arg source "$SOURCE" \
    --arg target "$TARGET" \
    --arg title "$TITLE" \
    --arg description "$DESCRIPTION" \
    --arg labels "$LABELS" \
    --arg milestone "$MILESTONE" \
    --arg assignee "$ASSIGNEE" \
    --argjson remove_source "$REMOVE_SOURCE" \
    --argjson squash "$SQUASH" \
    --argjson draft "$DRAFT" \
    '{
        source_branch: $source,
        target_branch: $target,
        title: $title,
        description: (if $description == "" then null else $description end),
        labels: (if $labels == "" then null else $labels end),
        milestone_id: (if $milestone == "" then null else ($milestone | tonumber) end),
        assignee_id: (if $assignee == "" then null else ($assignee | tonumber) end),
        remove_source_branch: $remove_source,
        squash: $squash
    } | with_entries(select(.value != null))'
)

# Add draft prefix to title if requested
if [[ "$DRAFT" == "true" ]]; then
    data=$(echo "$data" | jq --arg title "Draft: $TITLE" '.title = $title')
fi

# Create the merge request
result=$(create_merge_request "$data")

# Output the result
echo "$result" | jq .

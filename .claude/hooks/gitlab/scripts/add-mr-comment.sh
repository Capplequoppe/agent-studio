#!/bin/bash
# Add a comment to a GitLab merge request
# Usage: add-mr-comment.sh <mr-iid> --body="Comment text" [options]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"

show_help() {
    cat <<EOF
Usage: add-mr-comment.sh <mr-iid> [options]

Add a comment to a GitLab merge request.

Arguments:
  mr-iid               Merge request IID (required)

Options:
  --body=TEXT          Comment body (required unless using --file)
  --file=PATH          Read comment body from file
  --line=NUM           Line number for inline comment (requires --path)
  --path=FILE          File path for inline comment (requires --line)
  --old-line=NUM       Line in old version (for removed lines)
  --new-line=NUM       Line in new version (for added/unchanged lines)
  --base-sha=SHA       Base commit SHA (for inline comments)
  --head-sha=SHA       Head commit SHA (for inline comments)
  --start-sha=SHA      Start commit SHA (for inline comments)
  --help               Show this help message

Examples:
  add-mr-comment.sh 123 --body="Looks good!"
  add-mr-comment.sh 123 --file=review.md
  add-mr-comment.sh 123 --body="Fix this" --path=src/main.ts --new-line=42
EOF
}

# Parse arguments
MR_IID=""
BODY=""
FILE=""
LINE=""
PATH_ARG=""
OLD_LINE=""
NEW_LINE=""
BASE_SHA=""
HEAD_SHA=""
START_SHA=""

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --body=*)
            BODY="${arg#*=}"
            ;;
        --file=*)
            FILE="${arg#*=}"
            ;;
        --line=*)
            LINE="${arg#*=}"
            ;;
        --path=*)
            PATH_ARG="${arg#*=}"
            ;;
        --old-line=*)
            OLD_LINE="${arg#*=}"
            ;;
        --new-line=*)
            NEW_LINE="${arg#*=}"
            ;;
        --base-sha=*)
            BASE_SHA="${arg#*=}"
            ;;
        --head-sha=*)
            HEAD_SHA="${arg#*=}"
            ;;
        --start-sha=*)
            START_SHA="${arg#*=}"
            ;;
        -*)
            echo "Unknown option: $arg" >&2
            show_help >&2
            exit 1
            ;;
        *)
            if [[ -z "$MR_IID" ]]; then
                MR_IID="$arg"
            else
                echo "Unexpected argument: $arg" >&2
                exit 1
            fi
            ;;
    esac
done

if [[ -z "$MR_IID" ]]; then
    echo "Error: Merge request IID is required" >&2
    show_help >&2
    exit 1
fi

# Get body from file if specified
if [[ -n "$FILE" ]]; then
    if [[ ! -f "$FILE" ]]; then
        echo "Error: File not found: $FILE" >&2
        exit 1
    fi
    BODY=$(cat "$FILE")
fi

if [[ -z "$BODY" ]]; then
    echo "Error: --body or --file is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Determine if this is an inline comment or a general note
if [[ -n "$PATH_ARG" ]]; then
    # Inline comment (discussion)
    # Need to get MR diff refs if not provided
    if [[ -z "$BASE_SHA" || -z "$HEAD_SHA" || -z "$START_SHA" ]]; then
        mr_json=$(get_merge_request "$MR_IID")
        if [[ -z "$BASE_SHA" ]]; then
            BASE_SHA=$(echo "$mr_json" | jq -r '.diff_refs.base_sha')
        fi
        if [[ -z "$HEAD_SHA" ]]; then
            HEAD_SHA=$(echo "$mr_json" | jq -r '.diff_refs.head_sha')
        fi
        if [[ -z "$START_SHA" ]]; then
            START_SHA=$(echo "$mr_json" | jq -r '.diff_refs.start_sha')
        fi
    fi

    # Build position object
    position=$(jq -n \
        --arg base "$BASE_SHA" \
        --arg head "$HEAD_SHA" \
        --arg start "$START_SHA" \
        --arg path "$PATH_ARG" \
        --arg old_line "$OLD_LINE" \
        --arg new_line "$NEW_LINE" \
        '{
            base_sha: $base,
            head_sha: $head,
            start_sha: $start,
            position_type: "text",
            new_path: $path,
            old_path: $path,
            old_line: (if $old_line == "" then null else ($old_line | tonumber) end),
            new_line: (if $new_line == "" then null else ($new_line | tonumber) end)
        } | with_entries(select(.value != null))'
    )

    data=$(jq -n \
        --arg body "$BODY" \
        --argjson position "$position" \
        '{
            body: $body,
            position: $position
        }'
    )

    result=$(add_mr_discussion "$MR_IID" "$data")
else
    # General note
    result=$(add_mr_note "$MR_IID" "$BODY")
fi

# Output the result
echo "$result" | jq .

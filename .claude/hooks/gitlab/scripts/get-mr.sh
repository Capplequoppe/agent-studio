#!/bin/bash
# Fetch a GitLab merge request by IID
# Usage: get-mr.sh <iid> [--format=json|markdown] [--with-changes]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

show_help() {
    cat <<EOF
Usage: get-mr.sh <iid> [options]

Fetch a GitLab merge request by its IID.

Arguments:
  iid                 Merge request IID (required)

Options:
  --format=FORMAT     Output format: json (default) or markdown
  --with-changes      Include file changes/diffs
  --help              Show this help message

Examples:
  get-mr.sh 123
  get-mr.sh 123 --format=markdown
  get-mr.sh 123 --with-changes
EOF
}

# Parse arguments
IID=""
FORMAT="json"
WITH_CHANGES=false

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --format=*)
            FORMAT="${arg#*=}"
            ;;
        --with-changes)
            WITH_CHANGES=true
            ;;
        -*)
            echo "Unknown option: $arg" >&2
            show_help >&2
            exit 1
            ;;
        *)
            if [[ -z "$IID" ]]; then
                IID="$arg"
            else
                echo "Unexpected argument: $arg" >&2
                exit 1
            fi
            ;;
    esac
done

if [[ -z "$IID" ]]; then
    echo "Error: Merge request IID is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Fetch the merge request
mr_json=$(get_merge_request "$IID")

# Optionally include changes
if [[ "$WITH_CHANGES" == "true" ]]; then
    changes_json=$(get_mr_changes "$IID")
    mr_json=$(echo "$mr_json" | jq --argjson changes "$(echo "$changes_json" | jq '.changes')" '. + {changes: $changes}')
fi

# Output based on format
case "$FORMAT" in
    json)
        echo "$mr_json" | jq .
        ;;
    markdown)
        format_mr_context "$mr_json"
        if [[ "$WITH_CHANGES" == "true" ]]; then
            echo ""
            echo "### Changed Files"
            echo ""
            echo "$mr_json" | jq -r '.changes[]? | "- `\(.new_path)`"'
        fi
        ;;
    *)
        echo "Unknown format: $FORMAT" >&2
        exit 1
        ;;
esac

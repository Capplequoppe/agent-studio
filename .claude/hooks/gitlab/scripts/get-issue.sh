#!/bin/bash
# Fetch a GitLab issue by IID
# Usage: get-issue.sh <iid> [--format=json|markdown]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

show_help() {
    cat <<EOF
Usage: get-issue.sh <iid> [options]

Fetch a GitLab issue by its IID.

Arguments:
  iid                 Issue IID (required)

Options:
  --format=FORMAT     Output format: json (default) or markdown
  --with-branch       Include branch strategy information
  --help              Show this help message

Examples:
  get-issue.sh 123
  get-issue.sh 123 --format=markdown
  get-issue.sh 123 --with-branch
EOF
}

# Parse arguments
IID=""
FORMAT="json"
WITH_BRANCH=false

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --format=*)
            FORMAT="${arg#*=}"
            ;;
        --with-branch)
            WITH_BRANCH=true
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
    echo "Error: Issue IID is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Fetch the issue
issue_json=$(get_issue "$IID")

if [[ "$WITH_BRANCH" == "true" ]]; then
    branch_strategy=$(determine_branch_strategy "$issue_json")
    issue_json=$(echo "$issue_json" | jq --argjson branch "$branch_strategy" '. + {branch_strategy: $branch}')
fi

# Output based on format
case "$FORMAT" in
    json)
        echo "$issue_json" | jq .
        ;;
    markdown)
        format_issue_context "$issue_json"
        if [[ "$WITH_BRANCH" == "true" ]]; then
            echo ""
            echo "### Branch Strategy"
            echo ""
            echo "- **Case**: $(echo "$issue_json" | jq -r '.branch_strategy.case_type')"
            echo "- **Issue Branch**: \`$(echo "$issue_json" | jq -r '.branch_strategy.issue_branch')\`"
            echo "- **MR Target**: \`$(echo "$issue_json" | jq -r '.branch_strategy.mr_target')\`"
        fi
        ;;
    *)
        echo "Unknown format: $FORMAT" >&2
        exit 1
        ;;
esac

#!/bin/bash
# Fetch a GitLab epic by IID
# Usage: get-epic.sh <epic-iid> [--format=json|markdown] [--with-issues]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/config.sh"
source "$SCRIPT_DIR/../lib/api.sh"
source "$SCRIPT_DIR/../lib/utils.sh"

show_help() {
    cat <<EOF
Usage: get-epic.sh <epic-iid> [options]

Fetch a GitLab epic by its IID.

Arguments:
  epic-iid            Epic IID (required)

Options:
  --format=FORMAT     Output format: json (default) or markdown
  --with-issues       Include all issues in the epic
  --help              Show this help message

Examples:
  get-epic.sh 5
  get-epic.sh 5 --format=markdown
  get-epic.sh 5 --with-issues
EOF
}

# Parse arguments
EPIC_IID=""
FORMAT="json"
WITH_ISSUES=false

for arg in "$@"; do
    case "$arg" in
        --help)
            show_help
            exit 0
            ;;
        --format=*)
            FORMAT="${arg#*=}"
            ;;
        --with-issues)
            WITH_ISSUES=true
            ;;
        -*)
            echo "Unknown option: $arg" >&2
            show_help >&2
            exit 1
            ;;
        *)
            if [[ -z "$EPIC_IID" ]]; then
                EPIC_IID="$arg"
            else
                echo "Unexpected argument: $arg" >&2
                exit 1
            fi
            ;;
    esac
done

if [[ -z "$EPIC_IID" ]]; then
    echo "Error: Epic IID is required" >&2
    show_help >&2
    exit 1
fi

# Validate configuration
validate_config

# Fetch the epic
epic_json=$(get_epic "$EPIC_IID")

# Optionally include issues
if [[ "$WITH_ISSUES" == "true" ]]; then
    issues_json=$(list_epic_issues "$EPIC_IID")
    epic_json=$(echo "$epic_json" | jq --argjson issues "$issues_json" '. + {issues: $issues}')
fi

# Output based on format
case "$FORMAT" in
    json)
        echo "$epic_json" | jq .
        ;;
    markdown)
        iid=$(echo "$epic_json" | jq -r '.iid')
        title=$(echo "$epic_json" | jq -r '.title')
        description=$(echo "$epic_json" | jq -r '.description // "No description"')
        state=$(echo "$epic_json" | jq -r '.state')
        labels=$(echo "$epic_json" | jq -r '.labels | join(", ")')

        cat <<EOF
## Epic &${iid}: ${title}

**State**: ${state}
**Labels**: ${labels}

### Description

${description}
EOF

        if [[ "$WITH_ISSUES" == "true" ]]; then
            echo ""
            echo "### Issues in this Epic"
            echo ""
            echo "$epic_json" | jq -r '.issues[]? | "- **#\(.iid)**: \(.title) [\(.state)]"'
        fi
        ;;
    *)
        echo "Unknown format: $FORMAT" >&2
        exit 1
        ;;
esac

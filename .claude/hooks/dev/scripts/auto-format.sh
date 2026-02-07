#!/bin/bash
# PostToolUse hook: Auto-format files after Write/Edit
# Runs biome (Node.js) or cargo fmt (Rust) on modified files

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/detect-project.sh"

# Read hook input from stdin
INPUT=$(cat)

# Extract the file path from tool_input
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty')

if [[ -z "$FILE_PATH" ]]; then
    exit 0
fi

# Skip non-code files
case "$FILE_PATH" in
    *.md|*.json|*.yaml|*.yml|*.toml|*.lock|*.txt|*.log)
        exit 0
        ;;
esac

# Detect project type
PROJECT_TYPE=$(detect_project_type "$FILE_PATH")

if [[ "$PROJECT_TYPE" == "unknown" ]]; then
    exit 0
fi

# Get package directory for monorepo support
PACKAGE_DIR=$(get_package_dir "$FILE_PATH")

# Run formatter
case "$PROJECT_TYPE" in
    nodejs)
        if has_biome "$PACKAGE_DIR"; then
            # Run biome on the specific file
            cd "${CLAUDE_PROJECT_DIR:-.}"
            if pnpm biome check --write "$FILE_PATH" 2>&1; then
                : # Success, no output needed
            else
                # Non-zero exit is OK, biome reports issues but still formats
                :
            fi
        fi
        ;;
    rust)
        if has_cargo; then
            # rustfmt the specific file
            if rustfmt "$FILE_PATH" 2>&1; then
                :
            fi
        fi
        ;;
esac

exit 0

#!/bin/bash
# PostToolUse async hook: Run type checking in background
# Returns results to Claude via systemMessage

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

# Skip non-code files that don't need type checking
case "$FILE_PATH" in
    *.md|*.json|*.yaml|*.yml|*.lock|*.txt|*.log|*.sh|*.bash)
        exit 0
        ;;
esac

# Detect project type
PROJECT_TYPE=$(detect_project_type "$FILE_PATH")

if [[ "$PROJECT_TYPE" == "unknown" ]]; then
    exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Run type checker and capture output
OUTPUT=""
EXIT_CODE=0

case "$PROJECT_TYPE" in
    nodejs)
        if [[ "$FILE_PATH" == *.ts || "$FILE_PATH" == *.tsx ]]; then
            OUTPUT=$(pnpm typecheck 2>&1) || EXIT_CODE=$?
        fi
        ;;
    rust)
        if [[ "$FILE_PATH" == *.rs ]]; then
            OUTPUT=$(cargo check 2>&1) || EXIT_CODE=$?
        fi
        ;;
esac

# Only report if there are errors
if [[ $EXIT_CODE -ne 0 ]]; then
    # Truncate output if too long
    if [[ ${#OUTPUT} -gt 2000 ]]; then
        OUTPUT="${OUTPUT:0:2000}...(truncated)"
    fi

    jq -n --arg msg "Type check errors after editing $FILE_PATH:

\`\`\`
$OUTPUT
\`\`\`" '{
        systemMessage: $msg
    }'
fi

exit 0

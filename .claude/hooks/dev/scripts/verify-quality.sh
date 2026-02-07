#!/bin/bash
# Stop hook: Verify quality gates before Claude stops
# Only checks files modified in the current git session (uncommitted changes)
# Set QUALITY_GATE_FULL=1 to check entire codebase

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/detect-project.sh"

# Read hook input from stdin
INPUT=$(cat)

# Check if stop hook is already active (prevent infinite loop)
STOP_HOOK_ACTIVE=$(echo "$INPUT" | jq -r '.stop_hook_active // false')
if [[ "$STOP_HOOK_ACTIVE" == "true" ]]; then
    exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# Get list of modified files (staged + unstaged)
MODIFIED_FILES=$(git diff --name-only HEAD 2>/dev/null || git diff --name-only 2>/dev/null || echo "")

# If no modified files, nothing to check
if [[ -z "$MODIFIED_FILES" ]]; then
    exit 0
fi

# Filter to code files only
TS_FILES=$(echo "$MODIFIED_FILES" | grep -E '\.(ts|tsx)$' || true)
RS_FILES=$(echo "$MODIFIED_FILES" | grep -E '\.rs$' || true)

# If no code files modified, nothing to check
if [[ -z "$TS_FILES" && -z "$RS_FILES" ]]; then
    exit 0
fi

ERRORS=""

# Check TypeScript files with biome (faster than full typecheck)
if [[ -n "$TS_FILES" ]]; then
    # Run biome check only on modified files
    LINT_OUTPUT=""
    for file in $TS_FILES; do
        if [[ -f "$file" ]]; then
            FILE_LINT=$(pnpm biome check "$file" 2>&1 || true)
            if echo "$FILE_LINT" | grep -q "error"; then
                LINT_OUTPUT+="$FILE_LINT"$'\n'
            fi
        fi
    done

    if [[ -n "$LINT_OUTPUT" ]]; then
        ERRORS+="Lint errors in modified files:
\`\`\`
$(echo "$LINT_OUTPUT" | head -30)
\`\`\`

"
    fi
fi

# Check Rust files with cargo check (scoped if possible)
if [[ -n "$RS_FILES" ]]; then
    # Just run clippy on the specific files if in a cargo project
    if [[ -f "Cargo.toml" ]]; then
        CLIPPY_OUTPUT=$(cargo clippy --quiet 2>&1 | head -20 || true)
        # Only report if there are actual errors (not just warnings)
        if echo "$CLIPPY_OUTPUT" | grep -q "error\["; then
            ERRORS+="Rust errors:
\`\`\`
$CLIPPY_OUTPUT
\`\`\`

"
        fi
    fi
fi

# If there are errors, block stopping
if [[ -n "$ERRORS" ]]; then
    jq -n --arg reason "Quality issues found in modified files:

$ERRORS

Fix these issues or set QUALITY_GATE_FULL=0 to skip checks." '{
        decision: "block",
        reason: $reason
    }'
    exit 0
fi

# All checks passed
exit 0

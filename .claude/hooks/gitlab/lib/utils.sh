#!/bin/bash
# Common utility functions for GitLab hooks

set -euo pipefail

# Convert a string to kebab-case
to_kebab_case() {
    local input="$1"
    local max_length="${2:-50}"

    echo "$input" \
        | tr '[:upper:]' '[:lower:]' \
        | sed 's/[^a-z0-9]/-/g' \
        | sed 's/--*/-/g' \
        | sed 's/^-//' \
        | sed 's/-$//' \
        | cut -c1-"$max_length" \
        | sed 's/-$//'
}

# Parse labels to extract execution plan and phase
parse_labels() {
    local labels_json="$1"

    local execution_plan phase
    execution_plan=$(echo "$labels_json" | jq -r '.[] | select(startswith("execution-plan::")) | sub("execution-plan::"; "")' | head -1)
    phase=$(echo "$labels_json" | jq -r '.[] | select(startswith("phase::")) | sub("phase::"; "")' | head -1)

    jq -n \
        --arg execution_plan "$execution_plan" \
        --arg phase "$phase" \
        '{
            execution_plan: (if $execution_plan == "" then null else $execution_plan end),
            phase: (if $phase == "" then null else $phase end)
        }'
}

# Determine branch strategy based on issue/epic context
# Returns JSON with branch names and MR target
determine_branch_strategy() {
    local issue_json="$1"

    local iid title epic_iid labels execution_plan phase
    iid=$(echo "$issue_json" | jq -r '.iid')
    title=$(echo "$issue_json" | jq -r '.title')
    epic_iid=$(echo "$issue_json" | jq -r '.epic.iid // empty')
    labels=$(echo "$issue_json" | jq '.labels')

    local label_info
    label_info=$(parse_labels "$labels")
    execution_plan=$(echo "$label_info" | jq -r '.execution_plan // empty')
    phase=$(echo "$label_info" | jq -r '.phase // empty')

    local title_slug
    title_slug=$(to_kebab_case "$title" 50)

    local case_type root_branch phase_branch epic_branch issue_branch mr_target

    if [[ -n "$execution_plan" && -n "$phase" ]]; then
        # Case A: Multi-phase execution plan
        case_type="execution_plan"
        root_branch="plan/${execution_plan}"
        phase_branch="phase/${execution_plan}/${phase}"
        issue_branch="feat/${iid}-${title_slug}"
        mr_target="$phase_branch"
    elif [[ -n "$epic_iid" ]]; then
        # Case B: Single epic
        case_type="epic"
        local epic_title
        epic_title=$(echo "$issue_json" | jq -r '.epic.title // empty')
        local epic_slug
        epic_slug=$(to_kebab_case "$epic_title" 30)
        epic_branch="epic/${epic_iid}-${epic_slug}"
        issue_branch="feat/${iid}-${title_slug}"
        mr_target="$epic_branch"
    else
        # Case C: Standalone issue
        case_type="standalone"
        issue_branch="feat/${iid}-${title_slug}"
        mr_target="master"
    fi

    jq -n \
        --arg case_type "$case_type" \
        --arg root_branch "${root_branch:-}" \
        --arg phase_branch "${phase_branch:-}" \
        --arg epic_branch "${epic_branch:-}" \
        --arg issue_branch "$issue_branch" \
        --arg mr_target "$mr_target" \
        '{
            case_type: $case_type,
            root_branch: (if $root_branch == "" then null else $root_branch end),
            phase_branch: (if $phase_branch == "" then null else $phase_branch end),
            epic_branch: (if $epic_branch == "" then null else $epic_branch end),
            issue_branch: $issue_branch,
            mr_target: $mr_target
        }'
}

# Format issue for context injection
format_issue_context() {
    local issue_json="$1"

    local iid title description state labels epic_title
    iid=$(echo "$issue_json" | jq -r '.iid')
    title=$(echo "$issue_json" | jq -r '.title')
    description=$(echo "$issue_json" | jq -r '.description // "No description"')
    state=$(echo "$issue_json" | jq -r '.state')
    labels=$(echo "$issue_json" | jq -r '.labels | join(", ")')
    epic_title=$(echo "$issue_json" | jq -r '.epic.title // "None"')

    cat <<EOF
## Issue #${iid}: ${title}

**State**: ${state}
**Labels**: ${labels}
**Epic**: ${epic_title}

### Description

${description}
EOF
}

# Format MR for context injection
format_mr_context() {
    local mr_json="$1"

    local iid title description state source_branch target_branch
    iid=$(echo "$mr_json" | jq -r '.iid')
    title=$(echo "$mr_json" | jq -r '.title')
    description=$(echo "$mr_json" | jq -r '.description // "No description"')
    state=$(echo "$mr_json" | jq -r '.state')
    source_branch=$(echo "$mr_json" | jq -r '.source_branch')
    target_branch=$(echo "$mr_json" | jq -r '.target_branch')

    cat <<EOF
## Merge Request !${iid}: ${title}

**State**: ${state}
**Source Branch**: ${source_branch}
**Target Branch**: ${target_branch}

### Description

${description}
EOF
}

# Read JSON from stdin (for hook input)
read_hook_input() {
    cat
}

# Output hook result as JSON
output_hook_result() {
    local additional_context="${1:-}"
    local decision="${2:-}"
    local reason="${3:-}"

    if [[ -n "$decision" ]]; then
        jq -n \
            --arg decision "$decision" \
            --arg reason "$reason" \
            --arg context "$additional_context" \
            '{
                decision: $decision,
                reason: $reason,
                hookSpecificOutput: {
                    additionalContext: $context
                }
            }'
    elif [[ -n "$additional_context" ]]; then
        jq -n \
            --arg context "$additional_context" \
            '{
                hookSpecificOutput: {
                    additionalContext: $context
                }
            }'
    fi
}

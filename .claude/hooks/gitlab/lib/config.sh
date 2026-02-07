#!/bin/bash
# GitLab configuration and authentication utilities

set -euo pipefail

# Default GitLab host
DEFAULT_GITLAB_HOST="gabronickwontdiefromcovid.com"

# Get GitLab host from environment or default
get_gitlab_host() {
    echo "${GITLAB_HOST:-$DEFAULT_GITLAB_HOST}"
}

# Get GitLab token from .npmrc file
# Looks for //hostname/:_authToken=TOKEN pattern
get_gitlab_token() {
    local host
    host=$(get_gitlab_host)
    local npmrc_path="${CLAUDE_PROJECT_DIR:-.}/.npmrc"

    if [[ ! -f "$npmrc_path" ]]; then
        echo "Error: .npmrc not found at $npmrc_path" >&2
        return 1
    fi

    # Extract token for the GitLab registry
    local token
    token=$(grep -E "^//${host}.*:_authToken=" "$npmrc_path" 2>/dev/null | head -1 | sed 's/.*:_authToken=//' | tr -d '\r\n')

    if [[ -z "$token" ]]; then
        # Try alternative pattern
        token=$(grep -E "^//.*${host}.*:_authToken=" "$npmrc_path" 2>/dev/null | head -1 | sed 's/.*:_authToken=//' | tr -d '\r\n')
    fi

    if [[ -z "$token" ]]; then
        echo "Error: GitLab token not found in .npmrc for host $host" >&2
        return 1
    fi

    echo "$token"
}

# Get the GitLab project path from git remote
# Extracts owner/repo from the remote URL
get_project_path() {
    local remote_url
    remote_url=$(git remote get-url origin 2>/dev/null)

    if [[ -z "$remote_url" ]]; then
        echo "Error: Could not get git remote URL" >&2
        return 1
    fi

    # Handle SSH URL: git@host:owner/repo.git
    if [[ "$remote_url" =~ ^git@ ]]; then
        echo "$remote_url" | sed 's/git@[^:]*://' | sed 's/\.git$//'
        return 0
    fi

    # Handle HTTPS URL: https://host/owner/repo.git
    if [[ "$remote_url" =~ ^https?:// ]]; then
        echo "$remote_url" | sed 's|https\?://[^/]*/||' | sed 's/\.git$//'
        return 0
    fi

    echo "Error: Unrecognized git remote URL format: $remote_url" >&2
    return 1
}

# Get URL-encoded project path for API calls
get_encoded_project_path() {
    local path
    path=$(get_project_path)
    # URL encode: replace / with %2F
    echo "$path" | sed 's|/|%2F|g'
}

# Get the GitLab API base URL
get_api_base_url() {
    local host
    host=$(get_gitlab_host)
    echo "https://${host}/api/v4"
}

# Validate configuration
validate_config() {
    local errors=()

    if ! get_gitlab_token >/dev/null 2>&1; then
        errors+=("GitLab token not found")
    fi

    if ! get_project_path >/dev/null 2>&1; then
        errors+=("Could not determine project path from git remote")
    fi

    if [[ ${#errors[@]} -gt 0 ]]; then
        for err in "${errors[@]}"; do
            echo "Configuration error: $err" >&2
        done
        return 1
    fi

    return 0
}

# Export configuration as JSON
export_config_json() {
    local host token project_path api_base

    host=$(get_gitlab_host)
    token=$(get_gitlab_token) || token=""
    project_path=$(get_project_path) || project_path=""
    api_base=$(get_api_base_url)

    jq -n \
        --arg host "$host" \
        --arg project_path "$project_path" \
        --arg api_base "$api_base" \
        --arg has_token "$([[ -n "$token" ]] && echo "true" || echo "false")" \
        '{
            gitlab_host: $host,
            project_path: $project_path,
            api_base_url: $api_base,
            authenticated: ($has_token == "true")
        }'
}

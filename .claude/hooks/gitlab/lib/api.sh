#!/bin/bash
# GitLab API utilities

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/config.sh"

# Make an authenticated GitLab API request
# Usage: gitlab_api GET /projects/:id/issues
#        gitlab_api POST /projects/:id/issues '{"title": "..."}'
gitlab_api() {
    local method="$1"
    local endpoint="$2"
    local data="${3:-}"

    local api_base token
    api_base=$(get_api_base_url)
    token=$(get_gitlab_token)

    local url="${api_base}${endpoint}"

    local curl_args=(
        -s
        -X "$method"
        -H "PRIVATE-TOKEN: $token"
        -H "Content-Type: application/json"
    )

    if [[ -n "$data" ]]; then
        curl_args+=(-d "$data")
    fi

    local response http_code
    response=$(curl "${curl_args[@]}" -w "\n%{http_code}" "$url")
    http_code=$(echo "$response" | tail -n1)
    response=$(echo "$response" | sed '$d')

    if [[ "$http_code" -ge 200 && "$http_code" -lt 300 ]]; then
        echo "$response"
        return 0
    else
        echo "API Error (HTTP $http_code): $response" >&2
        return 1
    fi
}

# Get project details
get_project() {
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api GET "/projects/${project_path}"
}

# Get project ID
get_project_id() {
    get_project | jq -r '.id'
}

# Get issue by IID
get_issue() {
    local iid="$1"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api GET "/projects/${project_path}/issues/${iid}"
}

# List issues with optional filters
# Usage: list_issues [state] [labels] [per_page]
list_issues() {
    local state="${1:-opened}"
    local labels="${2:-}"
    local per_page="${3:-20}"

    local project_path
    project_path=$(get_encoded_project_path)

    local endpoint="/projects/${project_path}/issues?state=${state}&per_page=${per_page}"

    if [[ -n "$labels" ]]; then
        endpoint="${endpoint}&labels=${labels}"
    fi

    gitlab_api GET "$endpoint"
}

# Create an issue
# Usage: create_issue '{"title": "...", "description": "..."}'
create_issue() {
    local data="$1"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api POST "/projects/${project_path}/issues" "$data"
}

# Get epic by IID (from parent group)
get_epic() {
    local epic_iid="$1"
    local group_id
    group_id=$(get_project | jq -r '.namespace.id')
    gitlab_api GET "/groups/${group_id}/epics/${epic_iid}"
}

# List issues in an epic
list_epic_issues() {
    local epic_iid="$1"
    local group_id
    group_id=$(get_project | jq -r '.namespace.id')
    gitlab_api GET "/groups/${group_id}/epics/${epic_iid}/issues"
}

# Get merge request by IID
get_merge_request() {
    local iid="$1"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api GET "/projects/${project_path}/merge_requests/${iid}"
}

# List merge requests with optional filters
list_merge_requests() {
    local state="${1:-opened}"
    local per_page="${2:-20}"

    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api GET "/projects/${project_path}/merge_requests?state=${state}&per_page=${per_page}"
}

# Create a merge request
# Usage: create_merge_request '{"source_branch": "...", "target_branch": "...", "title": "..."}'
create_merge_request() {
    local data="$1"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api POST "/projects/${project_path}/merge_requests" "$data"
}

# Add a comment to a merge request
add_mr_note() {
    local mr_iid="$1"
    local body="$2"
    local project_path
    project_path=$(get_encoded_project_path)

    local data
    data=$(jq -n --arg body "$body" '{body: $body}')

    gitlab_api POST "/projects/${project_path}/merge_requests/${mr_iid}/notes" "$data"
}

# Add a comment to a specific line in a merge request
add_mr_discussion() {
    local mr_iid="$1"
    local data="$2"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api POST "/projects/${project_path}/merge_requests/${mr_iid}/discussions" "$data"
}

# Get merge request changes (diffs)
get_mr_changes() {
    local iid="$1"
    local project_path
    project_path=$(get_encoded_project_path)
    gitlab_api GET "/projects/${project_path}/merge_requests/${iid}/changes"
}

# Associate an issue with an epic
associate_issue_with_epic() {
    local epic_iid="$1"
    local issue_id="$2"
    local group_id
    group_id=$(get_project | jq -r '.namespace.id')
    gitlab_api POST "/groups/${group_id}/epics/${epic_iid}/issues/${issue_id}"
}

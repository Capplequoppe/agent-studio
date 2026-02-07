#!/bin/bash
# Project type detection utilities

set -euo pipefail

# Detect project type from a file path
# Returns: nodejs, rust, or unknown
detect_project_type() {
    local file_path="${1:-}"
    local dir="${CLAUDE_PROJECT_DIR:-.}"

    # If file path provided, check its location
    if [[ -n "$file_path" ]]; then
        # Check for Rust files
        if [[ "$file_path" == *.rs ]]; then
            echo "rust"
            return 0
        fi

        # Check for TypeScript/JavaScript files
        if [[ "$file_path" == *.ts || "$file_path" == *.tsx || "$file_path" == *.js || "$file_path" == *.jsx ]]; then
            echo "nodejs"
            return 0
        fi
    fi

    # Fall back to detecting from project root
    if [[ -f "$dir/Cargo.toml" ]]; then
        echo "rust"
    elif [[ -f "$dir/package.json" ]]; then
        echo "nodejs"
    else
        echo "unknown"
    fi
}

# Get the workspace/package directory for a file
# For monorepos, finds the nearest package.json or Cargo.toml
get_package_dir() {
    local file_path="${1:-}"
    local dir

    if [[ -n "$file_path" && -f "$file_path" ]]; then
        dir=$(dirname "$file_path")
    else
        dir="${CLAUDE_PROJECT_DIR:-.}"
    fi

    # Walk up to find package root
    while [[ "$dir" != "/" && "$dir" != "." ]]; do
        if [[ -f "$dir/package.json" ]] || [[ -f "$dir/Cargo.toml" ]]; then
            echo "$dir"
            return 0
        fi
        dir=$(dirname "$dir")
    done

    # Fall back to project root
    echo "${CLAUDE_PROJECT_DIR:-.}"
}

# Check if a package manager is available
has_pnpm() {
    command -v pnpm &>/dev/null
}

has_cargo() {
    command -v cargo &>/dev/null
}

has_biome() {
    local dir="${1:-.}"
    [[ -f "$dir/node_modules/.bin/biome" ]] || command -v biome &>/dev/null
}

# Get the appropriate lint command for the project
get_lint_command() {
    local project_type="${1:-}"
    local package_dir="${2:-.}"

    case "$project_type" in
        nodejs)
            if has_biome "$package_dir"; then
                echo "pnpm biome check --write"
            else
                echo "pnpm lint:fix"
            fi
            ;;
        rust)
            echo "cargo fmt"
            ;;
        *)
            echo ""
            ;;
    esac
}

# Get the appropriate type check command
get_typecheck_command() {
    local project_type="${1:-}"

    case "$project_type" in
        nodejs)
            echo "pnpm typecheck"
            ;;
        rust)
            echo "cargo check"
            ;;
        *)
            echo ""
            ;;
    esac
}

# Get the appropriate test command
get_test_command() {
    local project_type="${1:-}"
    local package_dir="${2:-}"

    case "$project_type" in
        nodejs)
            echo "pnpm test"
            ;;
        rust)
            echo "cargo test"
            ;;
        *)
            echo ""
            ;;
    esac
}

# Get the appropriate build command
get_build_command() {
    local project_type="${1:-}"

    case "$project_type" in
        nodejs)
            echo "pnpm build"
            ;;
        rust)
            echo "cargo build"
            ;;
        *)
            echo ""
            ;;
    esac
}

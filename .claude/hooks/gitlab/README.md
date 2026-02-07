# GitLab Hooks Architecture

This directory contains deterministic shell scripts and hook configurations to optimize GitLab operations in Claude Code skills.

## Goals

1. **Deterministic workflows**: Replace LLM-generated curl commands with pre-built scripts
2. **Token efficiency**: Reduce tokens spent on API call construction
3. **Consistent error handling**: Standardized responses and error messages
4. **Pre-fetched context**: Inject GitLab context at session start

## Directory Structure

```
.claude/hooks/gitlab/
├── README.md                    # This file
├── lib/
│   ├── config.sh               # Configuration and authentication
│   ├── api.sh                  # Low-level API utilities
│   └── utils.sh                # Common utilities
├── scripts/
│   ├── get-project-info.sh     # Get current project metadata
│   ├── get-issue.sh            # Fetch issue details
│   ├── list-issues.sh          # List issues with filters
│   ├── create-issue.sh         # Create a new issue
│   ├── get-epic.sh             # Fetch epic details
│   ├── list-epic-issues.sh     # List issues in an epic
│   ├── get-mr.sh               # Fetch merge request details
│   ├── create-mr.sh            # Create a merge request
│   ├── add-mr-comment.sh       # Add comment to MR
│   └── session-context.sh      # Generate session context
└── hooks.json                  # Hook configuration for skills
```

## Configuration

The scripts read configuration from:
1. `GITLAB_HOST` environment variable (or defaults to value in `.npmrc`)
2. `GITLAB_TOKEN` from `.npmrc` file
3. Git remote URL for project identification

## Usage

### As SessionStart Hook

Add to `.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup",
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/gitlab/scripts/session-context.sh",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

### In Skill Frontmatter

Skills can define hooks that run only when the skill is active:

```yaml
---
name: WorkOnGitlabIssue
hooks:
  PreToolUse:
    - matcher: "Bash"
      hooks:
        - type: command
          command: "$CLAUDE_PROJECT_DIR/.claude/hooks/gitlab/scripts/intercept-gitlab-api.sh"
---
```

## Scripts API

All scripts:
- Read JSON input from stdin (for hook context)
- Output JSON to stdout
- Exit 0 on success, 2 on blocking errors, 1 on non-blocking errors
- Support `--help` for usage information

### Example: Fetch Issue

```bash
.claude/hooks/gitlab/scripts/get-issue.sh 123
```

Output:
```json
{
  "iid": 123,
  "title": "Implement feature X",
  "description": "...",
  "labels": ["bug", "priority::high"],
  "epic": { "iid": 45, "title": "Epic Title" },
  "state": "opened"
}
```

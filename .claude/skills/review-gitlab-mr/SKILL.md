---
name: ReviewGitLabMergeRequest
description: Review merge request from GitLab
disable-model-invocation: true
context: fork
agent: code-reviewer
argument-hint: [merge-request-number]
allowed-tools: Read, Grep, Bash(git:*), Bash(glab:*), Bash(pnpm:*), Bash(.claude/hooks/gitlab/*), Glob
hooks:
  UserPromptSubmit:
    - hooks:
        - type: command
          command: "$CLAUDE_PROJECT_DIR/.claude/hooks/gitlab/scripts/skill-context-mr.sh"
          timeout: 15
          statusMessage: "Fetching MR details..."
---

## GitLab Helper Scripts

Use these deterministic scripts instead of crafting curl commands:

| Script | Purpose |
|--------|---------|
| `.claude/hooks/gitlab/scripts/get-mr.sh <iid>` | Fetch MR details |
| `.claude/hooks/gitlab/scripts/get-mr.sh <iid> --with-changes` | Fetch MR with diffs |
| `.claude/hooks/gitlab/scripts/add-mr-comment.sh <iid>` | Add review comment |

All scripts support `--help` for usage details.

## Steps

### 1. Review pre-fetched context

The hook has already fetched MR details and changed files. Review the context above for:
- MR title, description, and state
- Source and target branches
- List of changed files

### 2. Checkout the merge request branch

```bash
git fetch origin
git checkout origin/{source-branch}
```

### 3. Review the code changes

Use the code-reviewer subagent to analyze:
- Code quality and best practices
- Potential bugs or issues
- Security concerns
- Performance implications
- Test coverage

### 4. Add review comments

For each finding, use the helper script to add inline comments:

**General comment:**
```bash
.claude/hooks/gitlab/scripts/add-mr-comment.sh {mr-iid} --body="Overall feedback here"
```

**Inline comment on specific line:**
```bash
.claude/hooks/gitlab/scripts/add-mr-comment.sh {mr-iid} \
  --body="Suggestion: Consider using X instead of Y" \
  --path="src/file.ts" \
  --new-line=42
```

**Comment on removed line:**
```bash
.claude/hooks/gitlab/scripts/add-mr-comment.sh {mr-iid} \
  --body="Why was this removed?" \
  --path="src/file.ts" \
  --old-line=30
```

### 5. Summarize review

Provide a summary of:
- Number of issues found by severity (critical, major, minor, suggestion)
- Overall assessment (approve, request changes, or comment)
- Any blocking issues that must be resolved

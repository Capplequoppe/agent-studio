---
name: work-on-pr-comments
description: Address unresolved review comments on a GitHub pull request
disable-model-invocation: true
context: fork
argument-hint: [pull-request-number]
allowed-tools: Read, Grep, Bash(git:*), Bash(gh:*), Bash(pnpm:*), Glob, Write, Edit
---

## Steps

1. Use the `gh` CLI to get the details of pull request `$ARGUMENTS[0]`:
   ```
   gh pr view $ARGUMENTS[0] --json number,title,headRefName,baseRefName
   ```
2. Check out the pull request branch:
   ```
   gh pr checkout $ARGUMENTS[0]
   ```
3. Fetch all review comments and review threads on the pull request:
   ```
   gh api repos/{owner}/{repo}/pulls/{pr-number}/comments
   gh api repos/{owner}/{repo}/pulls/{pr-number}/reviews
   ```
   For threaded review comments, also fetch:
   ```
   gh api repos/{owner}/{repo}/pulls/{pr-number}/comments?per_page=100
   ```
4. Identify unresolved comments. On GitHub, review comments don't have a built-in "resolved" state like GitLab discussions. Instead:
   - Look for review threads where the last reply is NOT from the PR author
   - Look for comments with explicit action requests ("please fix", "should be", "consider changing", etc.)
   - Ignore comments that are purely informational or have already been acknowledged
5. For each unresolved comment:
   a. Read and understand the comment content and the code context it refers to (file path, line number)
   b. Read the relevant file and surrounding context
   c. Analyze what change is being requested
   d. Make the necessary code changes to address the comment
   e. After addressing the comment, reply to the review thread:
      ```
      gh api repos/{owner}/{repo}/pulls/{pr-number}/comments/{comment-id}/replies \
        --method POST -f body="Done — {brief explanation of changes made}"
      ```
6. After all comments are addressed, run linting and type checking:
   - `pnpm lint:fix`
   - `pnpm typecheck`
7. Commit all changes with a descriptive message referencing the PR.
8. Push the changes to the pull request branch:
   ```
   git push origin HEAD
   ```

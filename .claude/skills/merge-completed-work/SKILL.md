---
name: merge-completed-work
disable-model-invocation: true
description: Merge a completed phase, epic, or plan branch into its parent branch
argument-hint: [epic-iid or plan-name]
allowed-tools: Read, Grep, Bash(git:*), Bash(glab:*), Bash(curl:*), Glob
---

Useful Environment Variables:
- GITLAB_HOST: "gabronickwontdiefromcovid.com"
- GITLAB_TOKEN: can be found in @.npmrc

## Overview

This skill handles "upward merges" in the branching hierarchy established by the `WorkOnGitlabIssue` skill.
It merges a completed child branch into its parent:

- **Phase branch → plan branch** (when all issues in a phase epic are done)
- **Epic branch → master** (when all issues in a standalone epic are done)
- **Plan branch → master** (when all phases of an execution plan are done)

## Argument

The argument `$ARGUMENTS[0]` is interpreted as follows:

- **Numeric** → treated as an **epic IID** (for phase completion or single-epic completion)
- **Non-numeric** → treated as a **plan name** (for plan-to-master completion)

## Steps

### 1. Identify the repository

Extract the project path from `git remote get-url origin`. Determine the project ID and the closest parent group ID (see `publish-execution-plan` skill for group resolution logic).

### 2. Determine merge type

#### If argument is numeric (epic IID):

Fetch the epic from the GitLab API: `GET /api/v4/groups/:group_id/epics/:epic_iid`

Inspect the epic's labels:

- **Has `execution-plan::{plan-name}` AND `phase::{phase-name}`** → Phase completion
  - Source branch: `phase/{plan-name}/{phase-name}`
  - Target branch: `plan/{plan-name}`
- **No `execution-plan::*` label** → Single-epic completion
  - Derive `{epic-slug}` from the epic title, kebab-cased
  - Source branch: `epic/{epic-iid}-{epic-slug}`
  - Target branch: `master`

#### If argument is non-numeric (plan name):

This is a plan completion.
- Source branch: `plan/{plan-name}`
- Target branch: `master`

### 3. Verify readiness

#### For epic-based merges (phase or single-epic):

1. List all issues associated with the epic via `GET /api/v4/groups/:group_id/epics/:epic_iid/issues`
2. Check that **every issue is closed** (`state == "closed"`)
3. If any issues are still open, report them to the user and **abort**. Do not offer to proceed — the user must close or remove the issues first.

#### For plan completion:

1. Find all epics with the label `execution-plan::{plan-name}` via `GET /api/v4/groups/:group_id/epics?labels=execution-plan::{plan-name}`
2. For each phase epic, list its issues and verify all are closed
3. Also verify that all phase branches have already been merged into the plan branch (check for existing merged MRs, or compare branch HEADs)
4. If any phase has open issues or an unmerged branch, report the details and **abort**

### 4. Verify branch exists

1. Fetch latest from origin: `git fetch origin`
2. Confirm the source branch exists on origin: `git ls-remote --heads origin {source-branch}`
3. If the source branch does not exist, report the error and **abort** — there is nothing to merge

### 5. Check for open MRs targeting the source branch

List open MRs where the source branch is the target: `GET /api/v4/projects/:id/merge_requests?state=opened&target_branch={source-branch}`

If there are open MRs still targeting the source branch (i.e., unmerged issue branches):
- Report them to the user and **abort**

### 6. Present merge summary to the user

Before creating the MR, present:
- Source branch and target branch
- Number of commits being merged (via `git log origin/{target}..origin/{source} --oneline`)
- List of issues being delivered (from the epic)
- Ask for user confirmation before proceeding

### 7. Create the merge request

Create the MR via `POST /api/v4/projects/:id/merge_requests`:

```json
{
  "source_branch": "{source-branch}",
  "target_branch": "{target-branch}",
  "title": "{mr-title}",
  "description": "{mr-description}",
  "remove_source_branch": true
}
```

**MR title conventions**:
- Phase completion: `Merge {phase-name} into {plan-name}`
- Epic completion: `Merge epic #{epic-iid}: {epic-title}`
- Plan completion: `Merge plan: {plan-name}`

**MR description** should include:
- A summary section listing all issues delivered (with `#{iid}` references)
- For phase merges: the phase epic link
- For plan merges: links to all phase epics

Set `remove_source_branch: true` so the branch is cleaned up after merge.

Do NOT merge without user approval.

### 8. Report

Print:
- The MR URL
- Source → target branch
- Number of issues delivered
- Reminder that the user must approve and merge manually

## Merge hierarchy reference

```
plan/{plan-name} ──────────────────────────────► master
  │                                                ▲
  │  (this skill: plan completion)                 │
  │                                                │
  ├── phase/{plan-name}/{phase-1} ─────► plan/     │
  │     (this skill: phase completion)             │
  │                                                │
  └── phase/{plan-name}/{phase-2} ─────► plan/     │
                                                   │
epic/{epic-iid}-{slug} ───────────────────────────►│
      (this skill: epic completion)
```

## Notes

- This skill is read-only with respect to the working tree — it only creates MRs via the API. It does not merge, rebase, or modify local branches.
- `remove_source_branch: true` ensures stale branches are cleaned up after merge. The user can disable this in the MR UI if needed.
- If the source branch has conflicts with the target, the MR will still be created but GitLab will flag it as unmergeable. The user must resolve conflicts before merging.
- For plan completion, consider whether all phase MRs were merged with squash or regular merge — this affects the commit history on the plan branch.

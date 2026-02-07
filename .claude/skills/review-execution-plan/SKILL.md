---
name: review-execution-plan
description: Expert panel review of a local execution plan before implementation
argument-hint: [path-to-execution-plan] [expert-1] [expert-2] ...
allowed-tools: Read, Grep, Glob, Write, Edit, Task
---

## Overview

This skill convenes a panel of domain experts to scrutinize a local execution plan **before** it is
published or implemented.

**Two modes are available:**

1. **Agent Team Mode** (recommended for 3+ experts): Experts run as independent Claude instances that
   can debate findings, challenge each other, and reach consensus. Requires experimental feature flag.

2. **Subagent Mode** (fallback): Experts run as parallel subagents, each producing an independent
   report. Main session synthesizes.

The result is a hardened execution plan that has been stress-tested against multiple professional
perspectives.

## Arguments

- `$ARGUMENTS[0]` — path to the execution plan directory (e.g., `docs/execution-plans/reorg-validation`)
- `$ARGUMENTS[1..N]` — one or more expert roles to deploy (variable length)

**Example invocation**:
```
/review-execution-plan docs/execution-plans/reorg-validation "QA Lead" "Systems Architect" "Security Engineer"
```

### Suggested expert roles

| Role | Focus area |
|------|-----------|
| QA Lead | Test coverage gaps, missing edge cases, untestable requirements |
| Systems Architect | Structural soundness, layering violations, scalability concerns |
| Security Engineer | Attack surfaces, input validation gaps, secret handling, OWASP |
| Performance Engineer | Bottlenecks, memory growth, O(n) traps, caching strategy |
| DDD Specialist | Bounded context boundaries, aggregate design, ubiquitous language |
| API Designer | Contract consistency, versioning, backward compatibility |
| Reliability Engineer | Failure modes, graceful degradation, circuit breakers, timeouts |
| DevOps Engineer | Deployment strategy, rollback safety, feature flags, observability |

Custom roles are supported (e.g., "Blockchain Consensus Expert").

---

## Mode Selection

Check if agent teams are enabled:
- Look for `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in settings or environment
- If enabled AND 3+ experts requested: use **Agent Team Mode**
- Otherwise: use **Subagent Mode**

---

## Agent Team Mode (Recommended)

### 1. Validate the execution plan

- Confirm `$ARGUMENTS[0]` points to a valid execution plan directory
- Confirm the root `README.md` exists
- Identify all phase subdirectories and task files
- Confirm at least 3 expert roles were provided

### 2. Create the expert team

Tell Claude to create an agent team with all experts:

```
Create an agent team to review the execution plan at {path}.

Spawn {N} expert teammates:
- {Expert 1}: Focus on {domain}
- {Expert 2}: Focus on {domain}
...

IMPORTANT: Have the experts DEBATE their findings with each other. Each expert should:
1. Review all phases and tasks through their lens
2. Share critical findings with other experts
3. Challenge other experts' conclusions when they disagree
4. Build on each other's discoveries for cross-cutting concerns
5. Reach consensus on severity ratings

The goal is adversarial collaboration - experts should try to disprove each other's
findings to ensure only valid issues survive.

Each expert must write their final report to: {execution-plan-dir}/reviews/{role-slug}-review.md

After all experts finish debating and writing reports, synthesize findings into a
consolidated table sorted by severity.
```

### 3. Expert team workflow

The team lead coordinates:

1. **Spawn experts**: Each expert loads the execution plan files
2. **Initial review**: Each expert reviews all tasks through their lens
3. **Cross-examination**: Experts share findings and challenge each other
4. **Consensus building**: Experts debate severity ratings and recommendations
5. **Report writing**: Each expert writes their final report
6. **Synthesis**: Lead collects and consolidates all findings

### 4. Expert debate protocol

Experts should message each other when:
- They find a cross-cutting concern that affects another domain
- They disagree with another expert's severity rating
- They discover something that contradicts another finding
- They want to validate an assumption with a domain expert

Example debate:
```
Security Expert → QA Lead: "You marked input validation as minor, but the API
accepts user-controlled JSON that's deserialized without sanitization. This is
a critical injection risk. Should be elevated to critical."

QA Lead → Security Expert: "Agreed on the risk. But the acceptance criteria for
task 2.3 already covers input validation. The issue is the AC doesn't specify
*how* to validate. I'll update my finding to recommend specific validation rules."
```

### 5. Continue with synthesis (Step 4 below)

After the team completes, continue with the shared synthesis and interview steps.

---

## Subagent Mode (Fallback)

### 1. Validate the execution plan

Same as Agent Team Mode step 1.

### 2. Prepare the review context

Read and collect:
- The root `README.md` (full plan context)
- Each phase `README.md`
- Each task markdown file

### 3. Deploy expert sub-agents (in parallel)

For **each expert role**, launch a sub-agent using the Task tool. All experts launch in parallel.

Each sub-agent receives:

```
You are a {expert-role} conducting a professional review of an execution plan.

## Your expertise
Review the execution plan through the lens of your specialization. Be thorough,
critical, and constructive. Find issues that would cause problems during or
after implementation.

## Review scope
For EVERY task in EVERY phase, evaluate:
1. Does this task have gaps from a {expert-role} perspective?
2. Are the acceptance criteria sufficient and verifiable?
3. Are there risks or edge cases not addressed?
4. Are there implicit assumptions that should be explicit?
5. Are there dependency or ordering issues?

Also evaluate the plan as a whole for cross-cutting concerns.

## Output format
Write your report to: {execution-plan-dir}/reviews/{expert-role-slug}-review.md

Use this structure:
# {Expert Role} Review: {plan-name}

## Executive Summary
{2-3 sentence overall assessment}

## Plan-Level Findings
### Finding P-{n}: {title}
- **Severity**: critical | major | minor | suggestion
- **Description**: {what the issue is}
- **Recommendation**: {what should change}

## Phase-by-Phase Review
### {phase-name}
#### {task-filename}: {task-title}
- **Status**: pass | findings
- **Findings**: ...

## Summary Statistics
- Tasks reviewed: {count}
- Findings by severity: ...
```

---

## Shared Steps (Both Modes)

### 4. Collect and synthesize reports

After all experts complete:

1. Read all generated reports from `{execution-plan-dir}/reviews/`
2. Build a **consolidated findings table**:

   | # | Finding | Expert(s) | Severity | Phase | Task | Recommendation |
   |---|---------|-----------|----------|-------|------|----------------|

3. Deduplicate: merge findings raised by multiple experts
4. Sort by severity (critical → major → minor → suggestion)

### 5. Present findings and interview the user

Present findings grouped by severity. For each finding, ask:
- **Accept** — apply the recommendation
- **Reject** — discard (with optional reason)
- **Defer** — acknowledge but don't change now (add as note)

Use AskUserQuestion tool for efficient batch decisions.

### 6. Apply accepted changes

For each accepted finding:
1. Identify files to change
2. Apply using Edit tool:
   - Task files: update acceptance criteria, add test cases
   - Phase READMEs: update dependencies, revise goals
   - Root README: update architecture, add phases
3. Create new tasks or phases if needed

### 7. Apply deferred findings as notes

Append to relevant files:
```markdown
> **Deferred review note** ({expert-role}, {severity}): {finding summary}
> Reason for deferral: {user's reason}
```

### 8. Generate review summary

Write `{execution-plan-dir}/reviews/SUMMARY.md`:

```markdown
# Execution Plan Review Summary: {plan-name}

## Review Mode
{Agent Team | Subagent} with {N} experts

## Review Panel
| Expert | Report |
|--------|--------|
| {role} | [{role}-review.md](./{role-slug}-review.md) |

## Statistics
- Total findings: {count}
- Critical: {N} | Major: {N} | Minor: {N} | Suggestions: {N}
- Accepted: {N} | Rejected: {N} | Deferred: {N}

## Accepted Changes
| # | Finding | Expert(s) | Severity | Files Modified |
|---|---------|-----------|----------|----------------|

## Key Debates (Agent Team Mode only)
{Summary of significant expert disagreements and how they were resolved}
```

### 9. Report to user

Print:
- Mode used (Agent Team vs Subagent)
- Number of experts deployed
- Number of findings by severity
- Number of changes applied
- Path to review summary

---

## Agent Team Mode Advantages

When using agent teams, experts can:

| Capability | Benefit |
|------------|---------|
| **Challenge severity** | "That's not critical, here's why..." |
| **Share discoveries** | "I found this affects your domain too" |
| **Reach consensus** | "After debate, we agree this is major" |
| **Build on findings** | "Your security concern + my perf concern = critical" |
| **Resolve contradictions** | "We disagree, let's investigate together" |

This produces higher-quality findings because:
1. False positives get filtered out through debate
2. True issues get proper severity through consensus
3. Cross-domain issues get discovered through collaboration
4. Experts validate each other's assumptions

---

## Notes

- **Token cost**: Agent teams use significantly more tokens than subagents. Use for
  important plans where quality justifies the cost.
- **Enable agent teams**: Set `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in settings.json
- **Minimum experts**: Agent team mode works best with 3+ experts for meaningful debate.
- **Idempotent**: Can be re-run; previous reports are overwritten.
- **No code review**: This reviews the *plan*, not code. For post-implementation review,
  use `review-gitlab-epic` or `review-github-milestone`.

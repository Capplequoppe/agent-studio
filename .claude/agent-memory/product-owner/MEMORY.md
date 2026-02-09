# Product Owner Agent Memory

## Project Context
- Agent Identity Manager with Planning Bounded Context
- Execution plan reviews for dependency tracking enhancements

## Review Patterns

### MVP Definition Red Flags
- Plans treating all phases as equally essential without prioritization
- Success criteria with no P0/P1/P2 priorities
- Optional features (events, automation) bundled with core features
- **Pattern**: Always challenge "nice-to-have" features that add complexity without proportional user value

### Scope Creep Indicators
- Tasks with "logging only for now" + "future enhancement" comments
- Features described as "optional and can be deferred" in notes but required in dependencies
- Infrastructure implementation without concrete user value delivery
- **Pattern**: Identify and flag partial implementations that create technical debt

### User Value Assessment
- Missing user personas and workflow documentation
- Technical capabilities without user outcome mapping
- No UAT or beta testing strategy
- **Pattern**: Require user stories, not just technical tasks

### Delivery Risk Factors
- No feature flags or gradual rollout strategy
- Missing observability requirements (metrics, alerts)
- Unclear backward compatibility strategy
- Remote provider integrations with "best-effort" semantics
- **Pattern**: Flag production readiness gaps early

## Severity Rating Framework

### Critical
- Blocks delivery entirely
- Causes data loss or corruption
- Security vulnerabilities

### Major
- Significantly delays delivery (>2 weeks)
- Impacts >50% of users
- Unclear MVP boundaries
- Missing rollout strategy
- Complex features with unclear user value

### Minor
- Impacts <20% of users
- Has acceptable workarounds
- Documentation gaps
- Test coverage improvements

### Suggestion
- Nice-to-have improvements
- Future enhancements
- Style/consistency issues

## Consensus Building Tactics
- Lead with user value, not technical elegance
- Quantify impact: "This affects X% of users"
- Offer alternatives: "Instead of events, consider polling"
- Bridge concerns: "DevOps is right about observability, let's add metrics in Phase 3"
- Acknowledge constraints: "I understand the architectural purity concern, but delivery timeline matters"

## Key Questions for Plan Reviews
1. What's the minimum viable feature set?
2. Who are the users and what problems are we solving?
3. Can this be rolled out gradually with feature flags?
4. What happens if this feature causes production issues?
5. How do we measure success?
6. What's the cost of NOT building this vs building it?
7. Are we building infrastructure for hypothetical future needs?

## Dependency Tracking Review Insights
- Core value: querying unblocked items (Phases 1-4) = ~80% of user benefit
- Diminishing returns: event-driven features (Phase 5) = ~15% of user benefit for ~30% of complexity
- Integration testing: ~5% of user benefit but critical for confidence
- Remote provider sync: high complexity, validate user demand before implementing

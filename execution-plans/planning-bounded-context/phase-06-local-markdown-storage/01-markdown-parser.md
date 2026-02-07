# Task 6.1: MarkdownParser

## Title

Create MarkdownParser for reading/writing plan markdown files

## Description

Implement a utility class that handles parsing and generating markdown files for Plans. This includes parsing the README.md files, phase directories, and individual task markdown files into domain objects, and generating them from domain objects.

## Files

- `src/infrastructure/planning/local/markdown-parser.ts`
- `src/infrastructure/planning/local/markdown-parser.test.ts`

## Acceptance Criteria

- [ ] Parsing capabilities:
  - `parseRootReadme(content: string)`: Extract plan title, description from root README.md
  - `parsePhaseReadme(content: string)`: Extract epic title, description, status from phase README.md
  - `parseTaskFile(content: string)`: Extract work item title, description, status, acceptance criteria from task markdown
  - `parseStatusTable(content: string)`: Extract status from markdown table rows
- [ ] Generation capabilities:
  - `generateRootReadme(plan: Plan)`: Generate root README.md content
  - `generatePhaseReadme(epic: Epic, workItems: WorkItem[])`: Generate phase README.md
  - `generateTaskFile(workItem: WorkItem)`: Generate individual task markdown file
- [ ] Handles the execution-plans skill format:
  - Root `README.md` with plan overview and phase table
  - Phase subdirectories with `README.md` and numbered task files
  - Task files structured as GitHub issues
- [ ] Robust parsing (handles missing sections gracefully)
- [ ] Tests verify parsing and generation independently and as round-trips

## Test Cases

```typescript
describe('MarkdownParser', () => {
  describe('parseRootReadme') // extract title, description
  describe('parsePhaseReadme') // extract epic data
  describe('parseTaskFile') // extract work item data
  describe('generateRootReadme') // generate valid markdown
  describe('generatePhaseReadme') // generate valid markdown
  describe('generateTaskFile') // generate valid markdown
  describe('round-trip') // generate -> parse -> verify
})
```

## DDD / Clean Architecture / SOLID

- **Infrastructure Concern**: Markdown format is an infrastructure detail
- **SRP**: Only handles markdown parsing/generation
- **OCP**: New sections can be added to the format

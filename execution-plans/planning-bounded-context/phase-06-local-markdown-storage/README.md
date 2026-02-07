# Phase 6: Local Markdown Storage

## Status: Not Started

## Overview

Implement local file-based storage of Plans as markdown directory trees, compatible with the execution-plans skill format. This includes a markdown parser for reading plans and a writer for exporting them.

## Tasks

| Task | File | Description | Status |
|------|------|-------------|--------|
| 6.1 | `01-markdown-parser.md` | MarkdownParser for reading plan directories | Not Started |
| 6.2 | `02-markdown-plan-storage.md` | MarkdownPlanStorage implementing LocalPlanStorage | Not Started |

## Dependencies

- Phase 3: Application Layer Ports (LocalPlanStorage interface)
- Phase 2: Domain Entities & Aggregate

## Files Created

- `src/infrastructure/planning/local/markdown-parser.ts` + test
- `src/infrastructure/planning/local/markdown-plan-storage.ts` + test

## Verification

- Round-trip test: export plan to markdown -> import back -> verify data preserved
- Markdown format compatible with execution-plans skill structure
- All tests pass

# Development Hooks

Automatic linting, formatting, type checking, and compilation hooks for pnpm (Node.js) and cargo (Rust) projects.

## Hook Architecture

### PostToolUse Hooks (After file edits)

These run automatically after Write/Edit operations:

| Hook | What it does | Blocking? |
|------|--------------|-----------|
| `auto-format.sh` | Runs formatter (biome/cargo fmt) | No |
| `typecheck-async.sh` | Runs type checker in background | No (async) |

### Stop Hooks (Before Claude stops)

These verify quality gates before Claude finishes:

| Hook | What it does | Blocking? |
|------|--------------|-----------|
| `verify-quality.sh` | Checks lint, types, tests pass | Yes (if failures) |

## Project Detection

Scripts automatically detect project type:
- **Node.js**: Presence of `package.json` with pnpm
- **Rust**: Presence of `Cargo.toml`

For monorepos, scripts detect which project was modified based on file paths.

## Configuration

Add to `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/dev/scripts/auto-format.sh",
            "timeout": 60,
            "statusMessage": "Formatting..."
          },
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/dev/scripts/typecheck-async.sh",
            "async": true,
            "timeout": 120
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/dev/scripts/verify-quality.sh",
            "timeout": 300,
            "statusMessage": "Verifying quality gates..."
          }
        ]
      }
    ]
  }
}
```

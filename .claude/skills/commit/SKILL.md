---
name: commit
description: Commit the changes to the version control system
disable-model-invocation: true
---
# Commit Changes
Use a subagent to:
- Verify that the code passes all tests before committing
- Ensure all relevant files are staged for commit
- Create a meaningful commit message that summarizes the changes made while NOT mentioning Claude Code or subagents
- Follow the project's commit message conventions
- Push the commit to the appropriate branch in the version control system

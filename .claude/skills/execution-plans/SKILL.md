---
name: execution-plans
description: Execution plans for project implementation
---
# Building Execution Plans for Project Implementation
- Each execution plan should be stored as markdown files
- Each execution plan should have its own directory
- In the root if the execution plan directory there should be a `README.md` file that describes the execution plan as a whole
- Each Phase of the execution plan should have its own subfolder
- Each phase subfolder should have its own `README.md` file that describes the phase as a whole
- Each task of each phase should have its own markdown file within the phase subfolder
- Each task markdown file should be structured as a GitHub issue, with sections for:
  - Title
  - Description
  - Acceptance Criteria
  - Steps to Reproduce (if applicable)
  - Additional Notes
  - Test Cases (if applicable)
  - How it contributes to the overall execution plan
  - How it applies DDD, Clean Architecture, Clean Code and SOLID principles
  - The tasks should focus on WHAT needs to be done, not HOW to do it. Hence the tasks should not include large snippets of code or detailed implementation instructions

# Performing Tasks in Execution Plans
- When performing tasks, ensure to follow the guidelines outlined in the task markdown file
- After completing a task, update the markdown file to reflect any changes or additional notes
- After completing all tasks in a phase, update the phase `README.md` to reflect the completion status and any relevant notes
- After completing a task, use subagents to build and test the code related to the task
- After completing a task, commit the changes to the version control system with a meaningful commit message
- After completing all tasks in a phase, use subagents to perform a code review of the changes made in that phase and analyze all tasks of the phase against what was actually implemented to make sure that nothing was missed or deviated from the original plan
- After completing all phases in the execution plan, update the root `README.md` to reflect the completion status and any relevant notes
- After completing all phases in the execution plan, use subagents to perform a final code review of the entire execution plan implementation and analyze all phases against what was actually implemented to make sure that nothing was missed or deviated from the original plan
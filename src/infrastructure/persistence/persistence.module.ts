import { Module } from '@nestjs/common';
import { IdentityJsonRepository } from './json/identity-json.repository.js';
import { SkillJsonRepository } from './json/skill-json.repository.js';
import { SubAgentJsonRepository } from './json/subagent-json.repository.js';
import { TaskJsonRepository } from './json/task-json.repository.js';
import {
  IDENTITY_REPOSITORY,
  SKILL_REPOSITORY,
  SUBAGENT_REPOSITORY,
  TASK_REPOSITORY,
} from './persistence.constants.js';

@Module({
  providers: [
    {
      provide: IDENTITY_REPOSITORY,
      useFactory: () => new IdentityJsonRepository('.data/identities.json'),
    },
    {
      provide: SKILL_REPOSITORY,
      useFactory: () => new SkillJsonRepository('.data/skills.json'),
    },
    {
      provide: SUBAGENT_REPOSITORY,
      useFactory: () => new SubAgentJsonRepository('.data/subagents.json'),
    },
    {
      provide: TASK_REPOSITORY,
      useFactory: () => new TaskJsonRepository('.data/tasks.json'),
    },
  ],
  exports: [
    IDENTITY_REPOSITORY,
    SKILL_REPOSITORY,
    SUBAGENT_REPOSITORY,
    TASK_REPOSITORY,
  ],
})
export class PersistenceModule {}

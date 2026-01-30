import { Module } from '@nestjs/common';
import { PersistenceModule } from '../infrastructure/persistence/persistence.module.js';
import { SessionModule } from '../infrastructure/session/session.module.js';
import { TaskModule } from '../infrastructure/task/task.module.js';
import { IdentityController } from './controllers/identity.controller.js';
import { SessionController } from './controllers/session.controller.js';
import { SkillController } from './controllers/skill.controller.js';
import { SkillHooksController } from './controllers/skill-hooks.controller.js';
import { SubAgentController } from './controllers/subagent.controller.js';
import { SubAgentHooksController } from './controllers/subagent-hooks.controller.js';
import { TaskController } from './controllers/task.controller.js';

@Module({
  imports: [PersistenceModule, SessionModule, TaskModule],
  controllers: [
    IdentityController,
    SkillController,
    SkillHooksController,
    SubAgentController,
    SubAgentHooksController,
    TaskController,
    SessionController,
  ],
})
export class ApiModule {}

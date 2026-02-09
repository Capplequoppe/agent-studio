import { Module } from '@nestjs/common';
import { PersistenceModule } from '../infrastructure/persistence/persistence.module.js';
import { PlanningModule } from '../infrastructure/planning/planning.module.js';
import { SessionModule } from '../infrastructure/session/session.module.js';
import { TaskModule } from '../infrastructure/task/task.module.js';
import { IdentityController } from './controllers/identity.controller.js';
import { MetricsController } from './controllers/metrics.controller.js';
import { PlanController } from './controllers/plan.controller.js';
import { PlanEpicsController } from './controllers/plan-epics.controller.js';
import {
  PlanExportImportController,
  PlanSyncController,
} from './controllers/plan-sync.controller.js';
import {
  PlanDependenciesController,
  PlanWorkItemsController,
} from './controllers/plan-work-items.controller.js';
import { SessionController } from './controllers/session.controller.js';
import { SkillController } from './controllers/skill.controller.js';
import { SkillHooksController } from './controllers/skill-hooks.controller.js';
import { SubAgentController } from './controllers/subagent.controller.js';
import { SubAgentHooksController } from './controllers/subagent-hooks.controller.js';
import { TaskController } from './controllers/task.controller.js';

@Module({
  imports: [PersistenceModule, SessionModule, TaskModule, PlanningModule],
  controllers: [
    IdentityController,
    MetricsController,
    PlanController,
    PlanEpicsController,
    PlanWorkItemsController,
    PlanDependenciesController,
    PlanSyncController,
    PlanExportImportController,
    SkillController,
    SkillHooksController,
    SubAgentController,
    SubAgentHooksController,
    TaskController,
    SessionController,
  ],
})
export class ApiModule {}

import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ApiModule } from './api/api.module.js';
import { CallbackDomainModule } from './domain/callback/callback.module.js';
import { HookDomainModule } from './domain/hook/hook.module.js';
import { IdentityDomainModule } from './domain/identity/identity.module.js';
import { SessionDomainModule } from './domain/session/session.module.js';
import { SkillDomainModule } from './domain/skill/skill.module.js';
import { SubAgentDomainModule } from './domain/subagent/subagent.module.js';
import { TaskDomainModule } from './domain/task/task.module.js';
import { CallbackModule } from './infrastructure/callback/callback.module.js';
import { DeployModule } from './infrastructure/deploy/deploy.module.js';
import { PersistenceModule } from './infrastructure/persistence/persistence.module.js';
import { SessionModule } from './infrastructure/session/session.module.js';
import { TaskModule } from './infrastructure/task/task.module.js';

@Module({
  imports: [
    // Event system - must be first
    EventEmitterModule.forRoot(),

    // Domain modules
    IdentityDomainModule,
    SkillDomainModule,
    SubAgentDomainModule,
    HookDomainModule,
    SessionDomainModule,
    TaskDomainModule,
    CallbackDomainModule,

    // Infrastructure modules
    PersistenceModule,
    SessionModule,
    DeployModule,
    TaskModule,
    CallbackModule,

    // API module
    ApiModule,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import type { SkillRepository } from '../../domain/skill/skill.repository.js';
import type { SubAgentRepository } from '../../domain/subagent/subagent.repository.js';
import {
  IDENTITY_REPOSITORY,
  SKILL_REPOSITORY,
  SUBAGENT_REPOSITORY,
} from '../persistence/persistence.constants.js';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { DEPLOY_SERVICE } from './deploy.constants.js';
import { FileDeployService } from './file-deploy.service.js';

@Module({
  imports: [PersistenceModule],
  providers: [
    {
      provide: DEPLOY_SERVICE,
      useFactory: (
        identityRepository: IdentityRepository,
        skillRepository: SkillRepository,
        subAgentRepository: SubAgentRepository,
      ) =>
        new FileDeployService(
          identityRepository,
          skillRepository,
          subAgentRepository,
        ),
      inject: [IDENTITY_REPOSITORY, SKILL_REPOSITORY, SUBAGENT_REPOSITORY],
    },
  ],
  exports: [DEPLOY_SERVICE],
})
export class DeployModule {}

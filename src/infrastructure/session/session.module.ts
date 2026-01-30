import { Module } from '@nestjs/common';
import { SessionJsonRepository } from '../persistence/json/session-json.repository.js';
import { ClaudeQuerySessionService } from './claude-query-session.service.js';
import { SESSION_REPOSITORY, SESSION_SERVICE } from './session.constants.js';

@Module({
  providers: [
    {
      provide: SESSION_REPOSITORY,
      useFactory: () => new SessionJsonRepository('.data'),
    },
    {
      provide: SESSION_SERVICE,
      useClass: ClaudeQuerySessionService,
    },
  ],
  exports: [SESSION_REPOSITORY, SESSION_SERVICE],
})
export class SessionModule {}

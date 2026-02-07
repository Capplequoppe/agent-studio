import { Module } from '@nestjs/common';
import { DeployModule } from '../deploy/deploy.module.js';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { SessionModule } from '../session/session.module.js';
import {
  CompositeCompletionStrategy,
  ErrorCompletionStrategy,
  ResultMessageCompletionStrategy,
  StreamEndCompletionStrategy,
} from './strategies/index.js';
import {
  COMPLETION_STRATEGY,
  TASK_COMPLETION_DETECTOR,
  TASK_EXECUTOR_SERVICE,
} from './task.constants.js';
import { TaskCompletionDetectorService } from './task-completion-detector.service.js';
import { TaskEventListener } from './task-event.listener.js';
import { TaskExecutorServiceImpl } from './task-executor.service.js';

/**
 * Factory that creates the composite completion strategy with all strategies
 * in priority order:
 * 1. Error - Fail fast on errors
 * 2. ResultMessage - SDK result message signals completion
 * 3. StreamEnd - Fallback when stream ends naturally
 */
const completionStrategyFactory = () => {
  return new CompositeCompletionStrategy([
    new ErrorCompletionStrategy(),
    new ResultMessageCompletionStrategy(),
    new StreamEndCompletionStrategy(),
  ]);
};

@Module({
  imports: [PersistenceModule, DeployModule, SessionModule],
  providers: [
    {
      provide: COMPLETION_STRATEGY,
      useFactory: completionStrategyFactory,
    },
    {
      provide: TASK_COMPLETION_DETECTOR,
      useClass: TaskCompletionDetectorService,
    },
    {
      provide: TASK_EXECUTOR_SERVICE,
      useClass: TaskExecutorServiceImpl,
    },
    // Event listener for task created events (auto-start)
    TaskEventListener,
  ],
  exports: [
    TASK_EXECUTOR_SERVICE,
    TASK_COMPLETION_DETECTOR,
    COMPLETION_STRATEGY,
  ],
})
export class TaskModule {}

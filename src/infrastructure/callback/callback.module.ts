import { forwardRef, Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module.js';
import { TaskModule } from '../task/task.module.js';
import {
  CALLBACK_EXECUTOR_SERVICE,
  REPORT_TO_CALLBACK_HANDLER,
  WEBHOOK_CALLBACK_HANDLER,
} from './callback.constants.js';
import { CallbackExecutorServiceImpl } from './callback-executor.service.js';
import { ReportToCallbackHandler } from './handlers/report-to-callback.handler.js';
import { WebhookCallbackHandler } from './handlers/webhook-callback.handler.js';

@Module({
  imports: [PersistenceModule, forwardRef(() => TaskModule)],
  providers: [
    {
      provide: WEBHOOK_CALLBACK_HANDLER,
      useClass: WebhookCallbackHandler,
    },
    {
      provide: REPORT_TO_CALLBACK_HANDLER,
      useClass: ReportToCallbackHandler,
    },
    {
      provide: CALLBACK_EXECUTOR_SERVICE,
      useClass: CallbackExecutorServiceImpl,
    },
  ],
  exports: [CALLBACK_EXECUTOR_SERVICE],
})
export class CallbackModule {}

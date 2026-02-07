import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module.js';
import {
  CALLBACK_EXECUTOR_SERVICE,
  REPORT_TO_CALLBACK_HANDLER,
  WEBHOOK_CALLBACK_HANDLER,
} from './callback.constants.js';
import { CallbackEventListener } from './callback-event.listener.js';
import { CallbackExecutorServiceImpl } from './callback-executor.service.js';
import { ReportToCallbackHandler } from './handlers/report-to-callback.handler.js';
import { WebhookCallbackHandler } from './handlers/webhook-callback.handler.js';

@Module({
  imports: [PersistenceModule],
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
    // Event listener for task completion/failure events
    CallbackEventListener,
  ],
  exports: [CALLBACK_EXECUTOR_SERVICE],
})
export class CallbackModule {}

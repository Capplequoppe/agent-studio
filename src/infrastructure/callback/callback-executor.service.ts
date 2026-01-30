import { Inject, Injectable } from '@nestjs/common';
import type {
  CallbackExecutionContext,
  CallbackExecutionResult,
  CallbackExecutorService,
} from '../../application/callback/callback-executor.service.js';
import type {
  CallbackHandler,
  CallbackHandlerResult,
} from '../../application/callback/callback-handler.js';
import type { Callback } from '../../domain/callback/callback.entity.js';
import {
  REPORT_TO_CALLBACK_HANDLER,
  WEBHOOK_CALLBACK_HANDLER,
} from './callback.constants.js';

@Injectable()
export class CallbackExecutorServiceImpl implements CallbackExecutorService {
  private readonly handlers: CallbackHandler[];

  constructor(
    @Inject(WEBHOOK_CALLBACK_HANDLER)
    webhookHandler: CallbackHandler,
    @Inject(REPORT_TO_CALLBACK_HANDLER)
    reportToHandler: CallbackHandler,
  ) {
    this.handlers = [webhookHandler, reportToHandler];
  }

  async executeCallbacks(
    context: CallbackExecutionContext,
  ): Promise<CallbackExecutionResult> {
    // Get effective callbacks from task (merging identity defaults if needed)
    const effectiveCallbacks = context.task.getEffectiveCallbacks(
      context.identity.defaultCallbacks,
    );

    // Filter callbacks by trigger condition
    const triggeredCallbacks = effectiveCallbacks.filter((callback) =>
      callback.shouldTriggerFor(context.status),
    );

    if (triggeredCallbacks.length === 0) {
      return {
        results: [],
        totalCallbacks: 0,
        successCount: 0,
        failureCount: 0,
      };
    }

    console.log(
      `[CallbackExecutor] Executing ${triggeredCallbacks.length} callbacks for task ${context.task.id.value}`,
    );

    // Separate callbacks by type for execution strategy
    const webhooks = triggeredCallbacks.filter((c) => c.type.isWebhook);
    const reportTos = triggeredCallbacks.filter((c) => c.type.isReportTo);

    const results: CallbackHandlerResult[] = [];

    // Execute webhooks in parallel
    if (webhooks.length > 0) {
      const webhookResults = await this.executeCallbacksInParallel(
        webhooks,
        context,
      );
      results.push(...webhookResults);
    }

    // Execute report_to callbacks sequentially (to preserve order and avoid race conditions)
    if (reportTos.length > 0) {
      // Update chain path for report_to callbacks
      const updatedContext: CallbackExecutionContext = {
        ...context,
        chainPath: [...context.chainPath, context.identity.id.value],
      };
      const reportToResults = await this.executeCallbacksSequentially(
        reportTos,
        updatedContext,
      );
      results.push(...reportToResults);
    }

    const successCount = results.filter((r) => r.success).length;
    const failureCount = results.filter((r) => !r.success).length;

    console.log(
      `[CallbackExecutor] Completed ${results.length} callbacks: ${successCount} succeeded, ${failureCount} failed`,
    );

    return {
      results,
      totalCallbacks: triggeredCallbacks.length,
      successCount,
      failureCount,
    };
  }

  private async executeCallbacksInParallel(
    callbacks: Callback[],
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult[]> {
    const promises = callbacks.map((callback) =>
      this.executeCallback(callback, context),
    );
    return Promise.all(promises);
  }

  private async executeCallbacksSequentially(
    callbacks: Callback[],
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult[]> {
    const results: CallbackHandlerResult[] = [];
    for (const callback of callbacks) {
      const result = await this.executeCallback(callback, context);
      results.push(result);
    }
    return results;
  }

  private async executeCallback(
    callback: Callback,
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult> {
    const handler = this.handlers.find((h) => h.canHandle(callback));

    if (!handler) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: callback.type.value,
        message: `No handler found for callback type: ${callback.type.value}`,
      };
    }

    try {
      return await handler.handle(callback, context);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.error(
        `[CallbackExecutor] Error executing callback ${callback.id.value}:`,
        error,
      );
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: callback.type.value,
        message: `Handler error: ${errorMessage}`,
      };
    }
  }
}

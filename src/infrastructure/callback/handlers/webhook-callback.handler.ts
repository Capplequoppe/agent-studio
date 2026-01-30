import { Injectable } from '@nestjs/common';
import type {
  CallbackExecutionContext,
  CallbackHandler,
  CallbackHandlerResult,
} from '../../../application/callback/callback-handler.js';
import type { Callback } from '../../../domain/callback/callback.entity.js';

const MAX_RETRIES_DEFAULT = 3;
const RETRY_DELAY_BASE_MS = 1000;

@Injectable()
export class WebhookCallbackHandler implements CallbackHandler {
  canHandle(callback: Callback): boolean {
    return callback.type.isWebhook;
  }

  async handle(
    callback: Callback,
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult> {
    const config = callback.webhookConfig;
    if (!config) {
      return {
        success: false,
        callbackId: callback.id.value,
        callbackType: 'webhook',
        message: 'Webhook config is missing',
      };
    }

    const retryCount = config.retryCount ?? MAX_RETRIES_DEFAULT;
    let lastError: Error | null = null;

    const payload = this.buildPayload(context, config.includeResult);

    for (let attempt = 0; attempt <= retryCount; attempt++) {
      try {
        const response = await this.executeRequest(
          config.url,
          config.method,
          config.headers,
          payload,
          config.timeoutMs,
        );

        if (response.ok) {
          return {
            success: true,
            callbackId: callback.id.value,
            callbackType: 'webhook',
            message: `Webhook delivered successfully (status: ${response.status})`,
          };
        }

        // Non-retryable status codes
        if (response.status >= 400 && response.status < 500) {
          return {
            success: false,
            callbackId: callback.id.value,
            callbackType: 'webhook',
            message: `Webhook failed with client error (status: ${response.status})`,
          };
        }

        lastError = new Error(
          `HTTP ${response.status}: ${response.statusText}`,
        );
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
      }

      // Wait before retrying (exponential backoff)
      if (attempt < retryCount) {
        const delay = RETRY_DELAY_BASE_MS * 2 ** attempt;
        await this.delay(delay);
      }
    }

    return {
      success: false,
      callbackId: callback.id.value,
      callbackType: 'webhook',
      message: `Webhook failed after ${retryCount + 1} attempts: ${lastError?.message ?? 'Unknown error'}`,
    };
  }

  private buildPayload(
    context: CallbackExecutionContext,
    includeResult: boolean,
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = {
      taskId: context.task.id.value,
      taskTitle: context.task.title.value,
      identityId: context.identity.id.value,
      identityName: context.identity.name.value,
      status: context.status,
      completedAt: context.task.completedAt?.toISOString(),
    };

    if (includeResult) {
      if (context.status === 'completed') {
        payload.result = context.result;
      } else {
        payload.error = context.error;
      }
    }

    return payload;
  }

  private async executeRequest(
    url: string,
    method: string,
    headers: Readonly<Record<string, string>>,
    payload: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      return await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

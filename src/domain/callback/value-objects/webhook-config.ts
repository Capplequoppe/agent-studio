import {
  InvalidFormatError,
  InvalidLengthError,
  type ValidationError,
} from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export type HttpMethod = (typeof VALID_HTTP_METHODS)[number];

const MIN_TIMEOUT_MS = 1000;
const MAX_TIMEOUT_MS = 300000; // 5 minutes
const DEFAULT_TIMEOUT_MS = 30000; // 30 seconds
const DEFAULT_RETRY_COUNT = 3;
const MAX_RETRY_COUNT = 10;
const MAX_URL_LENGTH = 2048;
const MAX_HEADER_KEY_LENGTH = 256;
const MAX_HEADER_VALUE_LENGTH = 8192;

interface WebhookConfigProps {
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  retryCount: number;
  timeoutMs: number;
  includeResult: boolean;
}

export class WebhookConfig extends ValueObject<WebhookConfigProps> {
  private constructor(props: WebhookConfigProps) {
    super(props);
  }

  get url(): string {
    return this.props.url;
  }

  get method(): HttpMethod {
    return this.props.method;
  }

  get headers(): Readonly<Record<string, string>> {
    return this.props.headers;
  }

  get retryCount(): number {
    return this.props.retryCount;
  }

  get timeoutMs(): number {
    return this.props.timeoutMs;
  }

  get includeResult(): boolean {
    return this.props.includeResult;
  }

  static create(input: {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    retryCount?: number;
    timeoutMs?: number;
    includeResult?: boolean;
  }): Result<WebhookConfig, ValidationError> {
    // Validate URL
    const trimmedUrl = input.url.trim();
    if (trimmedUrl.length === 0) {
      return err(new InvalidLengthError('url', 0, 1, MAX_URL_LENGTH));
    }
    if (trimmedUrl.length > MAX_URL_LENGTH) {
      return err(
        new InvalidLengthError('url', trimmedUrl.length, 1, MAX_URL_LENGTH),
      );
    }

    try {
      const parsedUrl = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        return err(
          new InvalidFormatError('url', 'HTTP or HTTPS URL', trimmedUrl),
        );
      }
    } catch {
      return err(new InvalidFormatError('url', 'valid URL', trimmedUrl));
    }

    // Validate method
    const method = (input.method?.toUpperCase() ?? 'POST') as HttpMethod;
    if (!VALID_HTTP_METHODS.includes(method)) {
      return err(
        new InvalidFormatError(
          'method',
          `one of ${VALID_HTTP_METHODS.join(', ')}`,
          input.method ?? '',
        ),
      );
    }

    // Validate headers
    const headers = input.headers ?? {};
    for (const [key, value] of Object.entries(headers)) {
      if (key.length > MAX_HEADER_KEY_LENGTH) {
        return err(
          new InvalidLengthError(
            `headers.${key}`,
            key.length,
            1,
            MAX_HEADER_KEY_LENGTH,
          ),
        );
      }
      if (value.length > MAX_HEADER_VALUE_LENGTH) {
        return err(
          new InvalidLengthError(
            `headers.${key}`,
            value.length,
            0,
            MAX_HEADER_VALUE_LENGTH,
          ),
        );
      }
    }

    // Validate retryCount
    const retryCount = input.retryCount ?? DEFAULT_RETRY_COUNT;
    if (retryCount < 0 || retryCount > MAX_RETRY_COUNT) {
      return err(
        new InvalidFormatError(
          'retryCount',
          `number between 0 and ${MAX_RETRY_COUNT}`,
          String(retryCount),
        ),
      );
    }

    // Validate timeoutMs
    const timeoutMs = input.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (timeoutMs < MIN_TIMEOUT_MS || timeoutMs > MAX_TIMEOUT_MS) {
      return err(
        new InvalidFormatError(
          'timeoutMs',
          `number between ${MIN_TIMEOUT_MS} and ${MAX_TIMEOUT_MS}`,
          String(timeoutMs),
        ),
      );
    }

    const includeResult = input.includeResult ?? true;

    return ok(
      new WebhookConfig({
        url: trimmedUrl,
        method,
        headers: { ...headers },
        retryCount,
        timeoutMs,
        includeResult,
      }),
    );
  }

  override toString(): string {
    return `WebhookConfig(${this.props.method} ${this.props.url})`;
  }
}

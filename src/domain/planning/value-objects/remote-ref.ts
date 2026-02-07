import {
  InvalidFormatError,
  type ValidationError,
} from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const VALID_PROVIDERS = ['gitlab', 'github'] as const;

export type RemoteProviderType = (typeof VALID_PROVIDERS)[number];

interface RemoteRefProps {
  provider: RemoteProviderType;
  projectId: string;
  remoteId: string;
  url: string | undefined;
}

export class RemoteRef extends ValueObject<RemoteRefProps> {
  private constructor(props: RemoteRefProps) {
    super(props);
  }

  get provider(): RemoteProviderType {
    return this.props.provider;
  }

  get projectId(): string {
    return this.props.projectId;
  }

  get remoteId(): string {
    return this.props.remoteId;
  }

  get url(): string | undefined {
    return this.props.url;
  }

  static create(
    provider: string,
    projectId: string,
    remoteId: string,
    url?: string,
  ): Result<RemoteRef, ValidationError> {
    if (!VALID_PROVIDERS.includes(provider as RemoteProviderType)) {
      return err(
        new InvalidFormatError(
          'provider',
          `one of: ${VALID_PROVIDERS.join(', ')}`,
          provider,
        ),
      );
    }

    if (!projectId.trim()) {
      return err(
        new InvalidFormatError('projectId', 'non-empty string', projectId),
      );
    }

    if (!remoteId.trim()) {
      return err(
        new InvalidFormatError('remoteId', 'non-empty string', remoteId),
      );
    }

    const trimmedUrl = url?.trim() || undefined;

    return ok(
      new RemoteRef({
        provider: provider as RemoteProviderType,
        projectId: projectId.trim(),
        remoteId: remoteId.trim(),
        url: trimmedUrl,
      }),
    );
  }

  override toString(): string {
    return `${this.props.provider}:${this.props.projectId}#${this.props.remoteId}`;
  }
}

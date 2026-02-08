import { Injectable } from '@nestjs/common';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { ConfigService } from '@nestjs/config';

export interface RemoteProviderConfig {
  gitlab: {
    token: string | undefined;
    baseUrl: string;
  };
  github: {
    token: string | undefined;
  };
}

@Injectable()
export class RemoteProviderConfigService {
  private readonly _gitlab: RemoteProviderConfig['gitlab'];
  private readonly _github: RemoteProviderConfig['github'];

  constructor(configService: ConfigService) {
    this._gitlab = {
      token: configService.get<string>('GITLAB_TOKEN') || undefined,
      baseUrl:
        configService.get<string>('GITLAB_BASE_URL') || 'https://gitlab.com',
    };
    this._github = {
      token: configService.get<string>('GITHUB_TOKEN') || undefined,
    };
  }

  get gitlab(): RemoteProviderConfig['gitlab'] {
    return this._gitlab;
  }

  get github(): RemoteProviderConfig['github'] {
    return this._github;
  }

  get isGitLabConfigured(): boolean {
    return this._gitlab.token !== undefined && this._gitlab.token.length > 0;
  }

  get isGitHubConfigured(): boolean {
    return this._github.token !== undefined && this._github.token.length > 0;
  }
}

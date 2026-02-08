import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { RemoteProviderConfigService } from './remote-provider.config.js';

function createMockConfigService(
  env: Record<string, string | undefined>,
): ConfigService {
  return {
    get: <T>(key: string): T | undefined => env[key] as T | undefined,
  } as ConfigService;
}

describe('RemoteProviderConfigService', () => {
  it('should load GitLab config when token is set', () => {
    const configService = createMockConfigService({
      GITLAB_TOKEN: 'glpat-test-token',
      GITLAB_BASE_URL: 'https://gitlab.example.com',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.gitlab.token).toBe('glpat-test-token');
    expect(config.gitlab.baseUrl).toBe('https://gitlab.example.com');
    expect(config.isGitLabConfigured).toBe(true);
  });

  it('should use default GitLab base URL when not set', () => {
    const configService = createMockConfigService({
      GITLAB_TOKEN: 'glpat-test-token',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.gitlab.baseUrl).toBe('https://gitlab.com');
  });

  it('should report GitLab as not configured when token is missing', () => {
    const configService = createMockConfigService({});

    const config = new RemoteProviderConfigService(configService);

    expect(config.gitlab.token).toBeUndefined();
    expect(config.isGitLabConfigured).toBe(false);
  });

  it('should report GitLab as not configured when token is empty string', () => {
    const configService = createMockConfigService({
      GITLAB_TOKEN: '',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.gitlab.token).toBeUndefined();
    expect(config.isGitLabConfigured).toBe(false);
  });

  it('should load GitHub config when token is set', () => {
    const configService = createMockConfigService({
      GITHUB_TOKEN: 'ghp_test-token',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.github.token).toBe('ghp_test-token');
    expect(config.isGitHubConfigured).toBe(true);
  });

  it('should report GitHub as not configured when token is missing', () => {
    const configService = createMockConfigService({});

    const config = new RemoteProviderConfigService(configService);

    expect(config.github.token).toBeUndefined();
    expect(config.isGitHubConfigured).toBe(false);
  });

  it('should report GitHub as not configured when token is empty string', () => {
    const configService = createMockConfigService({
      GITHUB_TOKEN: '',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.github.token).toBeUndefined();
    expect(config.isGitHubConfigured).toBe(false);
  });

  it('should handle both providers configured simultaneously', () => {
    const configService = createMockConfigService({
      GITLAB_TOKEN: 'glpat-token',
      GITLAB_BASE_URL: 'https://gitlab.corp.com',
      GITHUB_TOKEN: 'ghp_token',
    });

    const config = new RemoteProviderConfigService(configService);

    expect(config.isGitLabConfigured).toBe(true);
    expect(config.isGitHubConfigured).toBe(true);
    expect(config.gitlab.token).toBe('glpat-token');
    expect(config.gitlab.baseUrl).toBe('https://gitlab.corp.com');
    expect(config.github.token).toBe('ghp_token');
  });

  it('should handle neither provider configured', () => {
    const configService = createMockConfigService({});

    const config = new RemoteProviderConfigService(configService);

    expect(config.isGitLabConfigured).toBe(false);
    expect(config.isGitHubConfigured).toBe(false);
    expect(config.gitlab.baseUrl).toBe('https://gitlab.com');
  });
});

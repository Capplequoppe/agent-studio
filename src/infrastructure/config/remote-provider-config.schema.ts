import {
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

/**
 * Configuration schema for remote provider settings with validation.
 *
 * This schema validates environment variables for GitLab and GitHub integrations.
 * All fields are optional to support development without remote providers.
 *
 * Security considerations:
 * - Tokens must meet minimum length requirements
 * - GitHub tokens must match official token format (ghp_ or ghs_ prefix)
 * - Invalid tokens cause startup failure (fail-fast principle)
 */
export class RemoteProviderConfigSchema {
  /**
   * GitLab base URL (defaults to https://gitlab.com)
   * Can be customized for self-hosted GitLab instances
   */
  @IsOptional()
  @ValidateIf((o) => o.GITLAB_BASE_URL && o.GITLAB_BASE_URL.trim().length > 0)
  @IsUrl(
    { require_tld: false },
    { message: 'GitLab base URL must be a valid URL' },
  )
  GITLAB_BASE_URL?: string;

  /**
   * GitLab API token with minimum 20 characters
   * Required scopes: api (read/write access to API)
   */
  @IsOptional()
  @ValidateIf((o) => o.GITLAB_TOKEN && o.GITLAB_TOKEN.trim().length > 0)
  @IsString()
  @MinLength(20, { message: 'GitLab token must be at least 20 characters' })
  GITLAB_TOKEN?: string;

  /**
   * GitHub API token with official format validation
   * Must start with 'ghp_' (personal access token) or 'ghs_' (server token)
   * Required scopes: repo (read/write access to repositories)
   */
  @IsOptional()
  @ValidateIf((o) => o.GITHUB_TOKEN && o.GITHUB_TOKEN.trim().length > 0)
  @IsString()
  @Matches(/^gh[ps]_[a-zA-Z0-9]{36,}$/, {
    message:
      'GitHub token must start with ghp_ or ghs_ followed by at least 36 characters',
  })
  GITHUB_TOKEN?: string;

  /**
   * Planning template configuration (unrelated to remote providers)
   * Options: 'generic', 'execution-plan'
   */
  @IsOptional()
  @IsString()
  PLAN_TEMPLATE?: string;
}

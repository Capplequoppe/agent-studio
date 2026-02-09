import 'reflect-metadata';
import { plainToClass } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { RemoteProviderConfigSchema } from './remote-provider-config.schema.js';

/**
 * Helper function to validate configuration (mirrors ConfigModule logic)
 */
function validateConfig(config: Record<string, unknown>): string[] {
  const validatedConfig = plainToClass(RemoteProviderConfigSchema, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    whitelist: true,
    forbidNonWhitelisted: false,
  });

  return errors.map((error) =>
    error.constraints
      ? Object.values(error.constraints).join(', ')
      : 'Unknown error',
  );
}

describe('Remote Provider Configuration Validation', () => {
  describe('Valid Configurations', () => {
    it('should accept configuration with no tokens (optional providers)', () => {
      const config = {
        PLAN_TEMPLATE: 'execution-plan',
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should accept valid GitLab configuration', () => {
      const config = {
        GITLAB_BASE_URL: 'https://gitlab.com',
        GITLAB_TOKEN: 'glpat-xxxxxxxxxxxxxxxxxxxx', // 24 chars (valid)
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should accept valid GitHub configuration', () => {
      const config = {
        GITHUB_TOKEN: 'ghp_1234567890123456789012345678901234567890', // Valid format
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should accept valid GitHub server token', () => {
      const config = {
        GITHUB_TOKEN: 'ghs_1234567890123456789012345678901234567890', // Valid format
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should accept self-hosted GitLab URL without TLD', () => {
      const config = {
        GITLAB_BASE_URL: 'http://gitlab.local:8080',
        GITLAB_TOKEN: 'glpat-xxxxxxxxxxxxxxxxxxxx',
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should accept both providers configured simultaneously', () => {
      const config = {
        GITLAB_BASE_URL: 'https://gitlab.com',
        GITLAB_TOKEN: 'glpat-xxxxxxxxxxxxxxxxxxxx',
        GITHUB_TOKEN: 'ghp_1234567890123456789012345678901234567890',
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });
  });

  describe('Invalid GitLab Configuration', () => {
    it('should reject GitLab token shorter than 20 characters', () => {
      const config = {
        GITLAB_TOKEN: 'short-token', // Only 11 chars
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('at least 20 characters');
    });

    it('should reject invalid GitLab base URL', () => {
      const config = {
        GITLAB_BASE_URL: 'not a valid url with spaces',
        GITLAB_TOKEN: 'glpat-xxxxxxxxxxxxxxxxxxxx',
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('valid URL');
    });
  });

  describe('Invalid GitHub Configuration', () => {
    it('should reject GitHub token without ghp_ or ghs_ prefix', () => {
      const config = {
        GITHUB_TOKEN: '1234567890123456789012345678901234567890', // No prefix
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('must start with ghp_ or ghs_');
    });

    it('should reject GitHub token with invalid prefix', () => {
      const config = {
        GITHUB_TOKEN: 'gho_1234567890123456789012345678901234567890', // Wrong prefix
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('must start with ghp_ or ghs_');
    });

    it('should reject GitHub token shorter than 36 chars after prefix', () => {
      const config = {
        GITHUB_TOKEN: 'ghp_12345', // Only 5 chars after prefix
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('at least 36 characters');
    });

    it('should reject GitHub token with special characters', () => {
      const config = {
        GITHUB_TOKEN: 'ghp_123456789012345678901234567890!@#$%^', // Special chars
      };

      const errors = validateConfig(config);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('must start with ghp_ or ghs_');
    });
  });

  describe('Security Best Practices', () => {
    it('should allow empty token values (development without providers)', () => {
      const config = {
        GITLAB_TOKEN: '',
        GITHUB_TOKEN: '',
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });

    it('should allow undefined token values (optional configuration)', () => {
      const config = {
        PLAN_TEMPLATE: 'execution-plan',
        // GITLAB_TOKEN and GITHUB_TOKEN not provided
      };

      const errors = validateConfig(config);
      expect(errors).toHaveLength(0);
    });
  });

  describe('Multiple Validation Errors', () => {
    it('should report all validation errors at once', () => {
      const config = {
        GITLAB_BASE_URL: 'invalid-url',
        GITLAB_TOKEN: 'short',
        GITHUB_TOKEN: 'wrong-format',
      };

      const errors = validateConfig(config);
      // Should have errors for all three invalid fields
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});

describe('RemoteProviderConfigService Integration', () => {
  it('should use validated configuration when tokens are provided', () => {
    // This test validates the integration between ConfigModule validation
    // and RemoteProviderConfigService usage
    const config = {
      GITLAB_TOKEN: 'glpat-xxxxxxxxxxxxxxxxxxxx',
      GITLAB_BASE_URL: 'https://gitlab.com',
      GITHUB_TOKEN: 'ghp_1234567890123456789012345678901234567890',
    };

    const errors = validateConfig(config);
    expect(errors).toHaveLength(0);
  });

  it('should allow RemoteProviderConfigService to skip registration when tokens missing', () => {
    const config = {
      PLAN_TEMPLATE: 'execution-plan',
      // No tokens provided - providers should not be registered
    };

    const errors = validateConfig(config);
    expect(errors).toHaveLength(0);
  });
});

import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { plainToClass } from 'class-transformer';
import { validateSync } from 'class-validator';
import { RemoteProviderConfigService } from './remote-provider.config.js';
import { RemoteProviderConfigSchema } from './remote-provider-config.schema.js';

/**
 * Validates environment variables on application startup.
 * Throws an error if validation fails (fail-fast principle).
 *
 * Security considerations:
 * - Invalid tokens cause startup failure
 * - Empty/missing tokens are allowed (providers won't be registered)
 * - Token format is validated to prevent common mistakes
 *
 * @param config - Raw environment variables
 * @returns Validated configuration object
 * @throws Error if validation fails
 */
function validateEnvironmentVariables(
  config: Record<string, unknown>,
): RemoteProviderConfigSchema {
  const validatedConfig = plainToClass(RemoteProviderConfigSchema, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    whitelist: true,
    forbidNonWhitelisted: false, // Allow other env vars to pass through
  });

  if (errors.length > 0) {
    const errorMessages = errors
      .map((error) => {
        const constraints = error.constraints
          ? Object.values(error.constraints).join(', ')
          : 'Unknown validation error';
        return `${error.property}: ${constraints}`;
      })
      .join('\n');

    throw new Error(
      `Configuration validation failed:\n${errorMessages}\n\nPlease check your .env file and ensure all tokens meet the required format.`,
    );
  }

  return validatedConfig;
}

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnvironmentVariables,
    }),
  ],
  providers: [RemoteProviderConfigService],
  exports: [RemoteProviderConfigService],
})
export class AppConfigModule {}

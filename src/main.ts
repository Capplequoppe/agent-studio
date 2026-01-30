import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  // Enable CORS for frontend
  app.enableCors({
    origin: ['http://localhost:5173', 'http://localhost:3005'],
    credentials: true,
  });

  // Swagger configuration - wrapped in try-catch to prevent startup failures
  try {
    const config = new DocumentBuilder()
      .setTitle('Agent Identity Manager')
      .setDescription(
        'API for managing AI agent identities, skills, subagents, and hooks. ' +
          'Create and configure unique personas with specialized capabilities.',
      )
      .setVersion('1.0')
      .addTag('identities', 'Manage agent personas and their configurations')
      .addTag('skills', 'Define reusable capabilities and behaviors')
      .addTag('subagents', 'Configure specialized agent instances')
      .addTag('hooks', 'Lifecycle event handlers for agents and skills')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('swagger', app, document);
    console.log('Swagger documentation: http://localhost:3005/swagger');
  } catch (error) {
    console.warn(
      'Warning: Swagger setup failed, API will work without documentation:',
      error instanceof Error ? error.message : error,
    );
  }

  await app.listen(3005);
  console.log('Application is running on: http://localhost:3005');
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});

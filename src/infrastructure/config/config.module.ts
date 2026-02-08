import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { RemoteProviderConfigService } from './remote-provider.config.js';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
  ],
  providers: [RemoteProviderConfigService],
  exports: [RemoteProviderConfigService],
})
export class AppConfigModule {}

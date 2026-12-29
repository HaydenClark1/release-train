import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CommitsModule } from './commits/commits.module';
import { EnvironmentsModule } from './environments/environments.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CommitsModule,
    EnvironmentsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { BitbucketModule } from '../bitbucket/bitbucket.module';
import { ServicesModule } from '../services/services.module';
import { EnvironmentsController } from './environments.controller';
import { EnvironmentsService } from './environments.service';

@Module({
  imports: [BitbucketModule, ServicesModule],
  controllers: [EnvironmentsController],
  providers: [EnvironmentsService],
})
export class EnvironmentsModule {}

import { Module } from '@nestjs/common';
import { BitbucketModule } from '../bitbucket/bitbucket.module';
import { ServicesModule } from '../services/services.module';
import { CommitsController } from './commits.controller';
import { CommitsService } from './commits.service';

@Module({
  imports: [BitbucketModule, ServicesModule],
  controllers: [CommitsController],
  providers: [CommitsService],
})
export class CommitsModule {}

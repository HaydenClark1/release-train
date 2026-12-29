import { Module } from '@nestjs/common';
import { ServicesRegistry } from './services.registry';

@Module({
  providers: [ServicesRegistry],
  exports: [ServicesRegistry],
})
export class ServicesModule {}

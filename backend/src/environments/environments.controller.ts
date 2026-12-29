import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Query,
} from '@nestjs/common';
import { ENVIRONMENTS, Environment } from '../common/types';
import { EnvironmentsService } from './environments.service';

/**
 * Deployment-state surface consumed by the dashboard.
 *   GET /api/environments?branch=
 *   GET /api/environments/:env?branch=
 */
@Controller('environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}

  @Get()
  getAll(@Query('branch') branch?: string) {
    return this.environments.getSnapshots(branch);
  }

  @Get(':env')
  getOne(@Param('env') env: string, @Query('branch') branch?: string) {
    if (!ENVIRONMENTS.includes(env as Environment)) {
      throw new BadRequestException(
        `Unknown environment "${env}". Expected one of: ${ENVIRONMENTS.join(', ')}`,
      );
    }
    return this.environments.buildSnapshot(env as Environment, branch);
  }
}

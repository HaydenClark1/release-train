import { Controller, Get, Param, Query } from '@nestjs/common';
import { CommitsService } from './commits.service';
import { CommitQuery } from '../common/types';

/**
 * REST surface consumed by the frontend.
 *   GET /api/services
 *   GET /api/commits?branch=&limit=
 *   GET /api/services/:serviceId/commits?branch=&limit=
 */
@Controller()
export class CommitsController {
  constructor(private readonly commits: CommitsService) {}

  @Get('services')
  listServices() {
    return this.commits.listServices();
  }

  @Get('commits')
  getAll(@Query('branch') branch?: string, @Query('limit') limit?: string) {
    return this.commits.getAll(this.toQuery(branch, limit));
  }

  @Get('services/:serviceId/commits')
  getForService(
    @Param('serviceId') serviceId: string,
    @Query('branch') branch?: string,
    @Query('limit') limit?: string,
  ) {
    return this.commits.getForService(serviceId, this.toQuery(branch, limit));
  }

  private toQuery(branch?: string, limit?: string): CommitQuery {
    const parsedLimit = limit !== undefined ? Number(limit) : undefined;
    return {
      branch: branch || undefined,
      limit:
        parsedLimit !== undefined &&
        Number.isFinite(parsedLimit) &&
        parsedLimit > 0
          ? Math.floor(parsedLimit)
          : undefined,
    };
  }
}

import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BitbucketService } from '../bitbucket/bitbucket.service';
import { ServicesRegistry } from '../services/services.registry';
import { Commit, CommitQuery, ServiceRef } from '../common/types';

export interface ServiceCommits {
  service: ServiceRef;
  commits: Commit[];
  /** Populated instead of `commits` when a single repo fails. */
  error?: string;
}

/**
 * Orchestrates commit retrieval across all release-train services. Owns the
 * service registry and the per-request defaults (branch, limit).
 */
@Injectable()
export class CommitsService {
  private readonly logger = new Logger(CommitsService.name);
  private readonly defaultBranch: string;
  private readonly defaultLimit: number;

  constructor(
    private readonly bitbucket: BitbucketService,
    private readonly registry: ServicesRegistry,
    private readonly config: ConfigService,
  ) {
    this.defaultBranch = this.config.get<string>('DEFAULT_BRANCH', 'main');
    this.defaultLimit = Number(this.config.get('COMMIT_LIMIT', 50));
  }

  listServices(): ServiceRef[] {
    return this.registry.list();
  }

  /** Commits for a single service. Throws 404 if the id is unknown. */
  async getForService(serviceId: string, query: CommitQuery): Promise<Commit[]> {
    const service = this.registry.find(serviceId);
    if (!service) {
      throw new NotFoundException(`Unknown service "${serviceId}"`);
    }
    return this.bitbucket.getCommits(
      service.id,
      service.repoSlug,
      query.branch ?? this.defaultBranch,
      query.limit ?? this.defaultLimit,
    );
  }

  /**
   * Commits for every service, fetched in parallel. A failure in one repo is
   * isolated to that service's entry rather than failing the whole response.
   */
  async getAll(query: CommitQuery): Promise<ServiceCommits[]> {
    const branch = query.branch ?? this.defaultBranch;
    const limit = query.limit ?? this.defaultLimit;

    return Promise.all(
      this.registry.list().map(async (service): Promise<ServiceCommits> => {
        try {
          const commits = await this.bitbucket.getCommits(
            service.id,
            service.repoSlug,
            branch,
            limit,
          );
          return { service, commits };
        } catch (err) {
          const message = (err as Error).message;
          this.logger.warn(`Skipping "${service.id}": ${message}`);
          return { service, commits: [], error: message };
        }
      }),
    );
  }
}

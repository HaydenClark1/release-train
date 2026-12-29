import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { load } from 'js-yaml';
import { BitbucketService } from '../bitbucket/bitbucket.service';
import { ServicesRegistry } from '../services/services.registry';
import {
  ENVIRONMENTS,
  Environment,
  EnvSnapshot,
  ServiceEnvState,
  ServiceRef,
} from '../common/types';
import { EnvFile } from './env-file.types';

/**
 * Builds per-environment deployment snapshots.
 *
 * Deployment state lives in one YAML file per environment
 * (environments/<env>.yml), where each service pins the single commit SHA
 * currently deployed there. The commit SHAs that have *reached* an environment
 * are derived by walking that repo's Bitbucket history from newest down to the
 * pinned commit.
 */
@Injectable()
export class EnvironmentsService {
  private readonly logger = new Logger(EnvironmentsService.name);
  private readonly dir: string;
  private readonly defaultBranch: string;
  private readonly historyLimit: number;
  /** Config-smell warnings we've already logged, so we don't repeat them per request. */
  private readonly warnedOnce = new Set<string>();

  constructor(
    private readonly bitbucket: BitbucketService,
    private readonly registry: ServicesRegistry,
    private readonly config: ConfigService,
  ) {
    this.dir = resolve(this.config.get<string>('ENVIRONMENTS_DIR', 'environments'));
    this.defaultBranch = this.config.get<string>('DEFAULT_BRANCH', 'main');
    // Deployed commits can trail HEAD by a lot, so look back further than the
    // commit-list endpoint's default.
    this.historyLimit = Number(this.config.get('ENV_HISTORY_LIMIT', 200));
  }

  /** Snapshots for every environment, in promotion order. */
  async getSnapshots(branch?: string): Promise<EnvSnapshot[]> {
    const b = branch || this.defaultBranch;
    return Promise.all(ENVIRONMENTS.map((env) => this.buildSnapshot(env, b)));
  }

  /**
   * Snapshot for one environment, built over the services the backend manages
   * (the registry). YAML entries for services not in the registry are ignored;
   * registry services absent from the YAML are reported as not deployed.
   */
  async buildSnapshot(env: Environment, branch?: string): Promise<EnvSnapshot> {
    const b = branch || this.defaultBranch;
    const file = this.loadEnvFile(env);

    const services = await Promise.all(
      this.registry.list().map(async (service): Promise<ServiceEnvState> => {
        const entry = file?.services?.[service.id];
        if (!entry) {
          return { serviceId: service.id, commitShas: [], isHeld: false };
        }
        return {
          serviceId: service.id,
          commitShas: await this.reachedShas(service, entry.commit, b),
          isHeld: entry.held ?? false,
        };
      }),
    );

    return { environment: env, services };
  }

  /**
   * All commit SHAs that have reached this environment: the pinned commit plus
   * every older commit, newest first. Falls back to just the pinned commit when
   * history is unavailable or the commit predates the lookback window.
   */
  private async reachedShas(
    service: ServiceRef,
    deployedSha: string,
    branch: string,
  ): Promise<string[]> {
    try {
      const commits = await this.bitbucket.getCommits(
        service.id,
        service.repoSlug,
        branch,
        this.historyLimit,
      );
      const shas = commits.map((c) => c.sha);
      // Env files use short SHAs; Bitbucket returns full hashes.
      const idx = shas.findIndex((s) => s.startsWith(deployedSha));
      if (idx === -1) {
        this.warnOnce(
          `missing:${service.id}:${deployedSha}`,
          `Deployed commit "${deployedSha}" for "${service.id}" not found in the ` +
            `last ${this.historyLimit} commits of "${branch}"; using pinned SHA only.`,
        );
        return [deployedSha];
      }
      return shas.slice(idx);
    } catch (err) {
      this.warnOnce(
        `history:${service.id}`,
        `Could not expand history for "${service.id}": ${(err as Error).message}`,
      );
      return [deployedSha];
    }
  }

  /** Logs a warning only the first time a given key is seen this process. */
  private warnOnce(key: string, message: string): void {
    if (this.warnedOnce.has(key)) return;
    this.warnedOnce.add(key);
    this.logger.warn(message);
  }

  private loadEnvFile(env: Environment): EnvFile | undefined {
    const path = resolve(this.dir, `${env}.yml`);
    if (!existsSync(path)) {
      this.logger.warn(`No env file at ${path}; treating "${env}" as empty.`);
      return undefined;
    }
    try {
      const parsed = load(readFileSync(path, 'utf8')) as EnvFile;
      return parsed ?? undefined;
    } catch (err) {
      this.logger.error(`Failed to parse ${path}: ${(err as Error).message}`);
      return undefined;
    }
  }
}

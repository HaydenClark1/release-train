/**
 * A single git commit, normalized into the shape the frontend expects.
 * Mirrors the `Commit` interface in frontend/src/types/index.ts.
 */
export interface Commit {
  sha: string;
  serviceId: string;
  jiraTicketId: string;
  message: string;
  author: string;
  timestamp: string;
}

/** One release-train service and the Bitbucket repo that backs it. */
export interface ServiceRef {
  /** Stable id used across the system, e.g. "svc-evs". */
  id: string;
  /** Human-readable name. */
  name: string;
  /** Bitbucket repository slug within the workspace, e.g. "evs". */
  repoSlug: string;
  /** Optional owning-team id, surfaced to the frontend for grouping/colour. */
  teamId?: string;
  /** Optional ids of services this one depends on, for the hold-impact graph. */
  dependsOn?: string[];
}

/** Options accepted when listing commits. */
export interface CommitQuery {
  /** Branch / revision to read from. Falls back to the configured default. */
  branch?: string;
  /** Max commits to return per service. Falls back to the configured limit. */
  limit?: number;
}

/** The deployment environments, ordered along the promotion pipeline. */
export type Environment = 'dev' | 'test' | 'qa' | 'production';

export const ENVIRONMENTS: Environment[] = ['dev', 'test', 'qa', 'production'];

/** One service's deployment state within a single environment. */
export interface ServiceEnvState {
  serviceId: string;
  /** SHAs of every commit that has reached this environment, newest first. */
  commitShas: string[];
  /** Held from promoting out of this environment on the next train. */
  isHeld: boolean;
}

/** The full deployment state of one environment. Mirrors the frontend type. */
export interface EnvSnapshot {
  environment: Environment;
  services: ServiceEnvState[];
}

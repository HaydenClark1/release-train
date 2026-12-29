import { ServiceRef } from '../common/types';

/**
 * The release-train services and their backing Bitbucket repos.
 *
 * `id` matches the service ids used by the frontend so that the resulting
 * commits line up with the dashboard's data model. `repoSlug` is the repo
 * slug within BITBUCKET_WORKSPACE — edit these to match your actual repos.
 *
 * This list can be overridden at runtime via the SERVICES_JSON env var
 * (see config loading in app.module.ts / bitbucket.service.ts).
 */
export const SERVICES: ServiceRef[] = [
  { id: 'svc-ffc-ui', name: 'ffc ui', repoSlug: 'ffc-ui', teamId: 'team-frontend', dependsOn: ['svc-api-facade'] },
  { id: 'svc-api-facade', name: 'api facade', repoSlug: 'api-facade', teamId: 'team-platform', dependsOn: ['svc-orchestrator'] },
  { id: 'svc-admin-facade', name: 'admin facade', repoSlug: 'admin-facade', teamId: 'team-platform', dependsOn: ['svc-orchestrator'] },
  { id: 'svc-admin-scheduler', name: 'admin scheduler', repoSlug: 'admin-scheduler', teamId: 'team-scheduler', dependsOn: ['svc-orchestrator'] },
  { id: 'svc-orchestrator', name: 'orchestrator', repoSlug: 'orchestrator', teamId: 'team-orchestration', dependsOn: ['svc-account-servicing', 'svc-evs', 'svc-communications'] },
  { id: 'svc-dealer-mgmt', name: 'dealer management', repoSlug: 'dealer-management', teamId: 'team-dealer', dependsOn: ['svc-account-servicing', 'svc-api-facade'] },
  { id: 'svc-account-servicing', name: 'account servicing', repoSlug: 'account-servicing', teamId: 'team-core', dependsOn: [] },
  { id: 'svc-evs', name: 'evs', repoSlug: 'evs', teamId: 'team-evs', dependsOn: [] },
  { id: 'svc-communications', name: 'communications', repoSlug: 'communications', teamId: 'team-comms', dependsOn: [] },
];

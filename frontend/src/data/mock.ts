import type { Team, Service, JiraStory, Commit, EnvSnapshot, ReleaseTrain } from '../types'

export const TEAMS: Team[] = [
  { id: 'team-platform',      name: 'Platform',      color: '#6366f1' },
  { id: 'team-orchestration', name: 'Orchestration', color: '#f59e0b' },
  { id: 'team-core',          name: 'Core',          color: '#22c55e' },
  { id: 'team-evs',           name: 'EVS',           color: '#3b82f6' },
  { id: 'team-comms',         name: 'Comms',         color: '#a855f7' },
  { id: 'team-dealer',        name: 'Dealer',        color: '#ec4899' },
  { id: 'team-scheduler',     name: 'Scheduler',     color: '#14b8a6' },
  { id: 'team-frontend',      name: 'Frontend',      color: '#f97316' },
]

// Dependency graph:
//   ffc-ui            → api-facade
//   api-facade        → orchestrator
//   admin-facade      → orchestrator
//   admin-scheduler   → orchestrator
//   dealer-mgmt       → account-servicing, api-facade
//   orchestrator      → account-servicing, evs, communications
//   communications    → (none)
//   evs               → (none)
//   account-servicing → (none)
export const SERVICES: Service[] = [
  { id: 'svc-ffc-ui',           name: 'ffc ui',              teamId: 'team-frontend',      dependsOn: ['svc-api-facade'] },
  { id: 'svc-api-facade',       name: 'api facade',          teamId: 'team-platform',      dependsOn: ['svc-orchestrator'] },
  { id: 'svc-admin-facade',     name: 'admin facade',        teamId: 'team-platform',      dependsOn: ['svc-orchestrator'] },
  { id: 'svc-admin-scheduler',  name: 'admin scheduler',     teamId: 'team-scheduler',     dependsOn: ['svc-orchestrator'] },
  { id: 'svc-orchestrator',     name: 'orchestrator',        teamId: 'team-orchestration', dependsOn: ['svc-account-servicing', 'svc-evs', 'svc-communications'] },
  { id: 'svc-dealer-mgmt',      name: 'dealer management',   teamId: 'team-dealer',        dependsOn: ['svc-account-servicing', 'svc-api-facade'] },
  { id: 'svc-account-servicing',name: 'account servicing',   teamId: 'team-core',          dependsOn: [] },
  { id: 'svc-evs',              name: 'evs',                 teamId: 'team-evs',           dependsOn: [] },
  { id: 'svc-communications',   name: 'communications',      teamId: 'team-comms',         dependsOn: [] },
]

export const STORIES: JiraStory[] = [
  { id: 'PLAT-101', title: 'API facade — per-client rate limit configuration',      teamId: 'team-platform',      priority: 'high' },
  { id: 'PLAT-102', title: 'Admin facade — OAuth2 token introspection endpoint',    teamId: 'team-platform',      priority: 'critical' },
  { id: 'PLAT-103', title: 'API facade — correlation ID propagation headers',       teamId: 'team-platform',      priority: 'medium' },
  { id: 'PLAT-104', title: 'Shared auth-token rollout (API + Admin facade)',         teamId: 'team-platform',      priority: 'high' },
  { id: 'ORCH-201', title: 'Orchestrator — saga pattern for account activation',    teamId: 'team-orchestration', priority: 'critical' },
  { id: 'ORCH-202', title: 'Orchestrator — dead-letter queue retry handling',       teamId: 'team-orchestration', priority: 'high' },
  { id: 'ORCH-203', title: 'Distributed tracing (orchestrator, API facade, comms)',  teamId: 'team-orchestration', priority: 'high' },
  { id: 'CORE-301', title: 'Account servicing — balance recalculation engine',      teamId: 'team-core',          priority: 'critical' },
  { id: 'CORE-302', title: 'Account servicing — soft-delete account endpoint',      teamId: 'team-core',          priority: 'medium' },
  { id: 'CORE-303', title: 'Account-ID migration (account, orchestrator, dealer, EVS)', teamId: 'team-core',       priority: 'critical' },
  { id: 'EVS-401',  title: 'EVS — charging session telemetry ingestion',            teamId: 'team-evs',           priority: 'high' },
  { id: 'EVS-402',  title: 'EVS — tariff rate lookup cache layer',                  teamId: 'team-evs',           priority: 'medium' },
  { id: 'COMMS-501',title: 'Communications — SMS delivery receipt webhook',         teamId: 'team-comms',         priority: 'medium' },
  { id: 'COMMS-502',title: 'Communications — bulk notification rate limiter',       teamId: 'team-comms',         priority: 'high' },
  { id: 'DEAL-601', title: 'Dealer management — onboarding workflow automation',    teamId: 'team-dealer',        priority: 'high' },
  { id: 'DEAL-602', title: 'Dealer management — multi-site hierarchy support',      teamId: 'team-dealer',        priority: 'medium' },
  { id: 'SCHED-701',title: 'Admin scheduler — scheduled payment reminder jobs',     teamId: 'team-scheduler',     priority: 'medium' },
  { id: 'SCHED-702',title: 'Admin scheduler — cron expression validation API',      teamId: 'team-scheduler',     priority: 'low' },
  { id: 'FRONT-801',title: 'FFC UI — mobile responsive dashboard layout',           teamId: 'team-frontend',      priority: 'high' },
  { id: 'FRONT-802',title: 'FFC UI — dark mode theme toggle',                       teamId: 'team-frontend',      priority: 'low' },
  { id: 'FRONT-803',title: 'FFC UI — EV session live status widget',                teamId: 'team-frontend',      priority: 'high' },
]

export const COMMITS: Commit[] = [
  // ffc-ui
  { sha: 'a1b2c3d', serviceId: 'svc-ffc-ui', jiraTicketId: 'FRONT-801', message: 'feat(ffc-ui): FRONT-801 responsive grid for dashboard',           author: 'alice',  timestamp: '2026-12-18T09:14:00Z' },
  { sha: 'b2c3d4e', serviceId: 'svc-ffc-ui', jiraTicketId: 'FRONT-802', message: 'feat(ffc-ui): FRONT-802 dark mode CSS variable layer',             author: 'alice',  timestamp: '2026-12-19T11:02:00Z' },
  { sha: 'c3d4e5f', serviceId: 'svc-ffc-ui', jiraTicketId: 'FRONT-803', message: 'feat(ffc-ui): FRONT-803 EV session live status polling widget',    author: 'alice',  timestamp: '2026-12-20T08:30:00Z' },

  // api-facade
  { sha: 'd4e5f6a', serviceId: 'svc-api-facade', jiraTicketId: 'PLAT-101', message: 'feat(api-facade): PLAT-101 per-client rate limit config',       author: 'bob',    timestamp: '2026-12-17T14:30:00Z' },
  { sha: 'e5f6a7b', serviceId: 'svc-api-facade', jiraTicketId: 'PLAT-103', message: 'feat(api-facade): PLAT-103 inject X-Correlation-ID header',     author: 'bob',    timestamp: '2026-12-18T16:45:00Z' },
  { sha: 'aa11bb2', serviceId: 'svc-api-facade', jiraTicketId: 'PLAT-104', message: 'feat(api-facade): PLAT-104 shared auth-token rollout',         author: 'bob',    timestamp: '2026-12-19T09:00:00Z' },

  // admin-facade
  { sha: 'f6a7b8c', serviceId: 'svc-admin-facade', jiraTicketId: 'PLAT-102', message: 'feat(admin-facade): PLAT-102 OAuth2 token introspection',     author: 'carol',  timestamp: '2026-12-16T10:00:00Z' },
  { sha: 'a7b8c9d', serviceId: 'svc-admin-facade', jiraTicketId: 'PLAT-102', message: 'test(admin-facade): PLAT-102 introspection integration tests', author: 'carol', timestamp: '2026-12-17T09:00:00Z' },
  { sha: 'cc33dd4', serviceId: 'svc-admin-facade', jiraTicketId: 'PLAT-104', message: 'feat(admin-facade): PLAT-104 shared auth-token rollout',       author: 'carol',  timestamp: '2026-12-19T10:00:00Z' },

  // admin-scheduler
  { sha: 'b8c9d0e', serviceId: 'svc-admin-scheduler', jiraTicketId: 'SCHED-701', message: 'feat(scheduler): SCHED-701 payment reminder job template',  author: 'dave',  timestamp: '2026-12-15T13:00:00Z' },
  { sha: 'c9d0e1f', serviceId: 'svc-admin-scheduler', jiraTicketId: 'SCHED-702', message: 'feat(scheduler): SCHED-702 cron expression validator',      author: 'dave',  timestamp: '2026-12-18T15:00:00Z' },

  // orchestrator
  { sha: 'd0e1f2a', serviceId: 'svc-orchestrator', jiraTicketId: 'ORCH-201', message: 'feat(orch): ORCH-201 saga state machine for account activation', author: 'eve',   timestamp: '2026-12-14T10:00:00Z' },
  { sha: 'e1f2a3b', serviceId: 'svc-orchestrator', jiraTicketId: 'ORCH-202', message: 'feat(orch): ORCH-202 dead-letter queue retry with backoff',      author: 'eve',   timestamp: '2026-12-16T12:00:00Z' },

  // dealer-management
  { sha: 'f2a3b4c', serviceId: 'svc-dealer-mgmt', jiraTicketId: 'DEAL-601', message: 'feat(dealer): DEAL-601 automated onboarding workflow',           author: 'frank', timestamp: '2026-12-17T11:00:00Z' },
  { sha: 'a3b4c5d', serviceId: 'svc-dealer-mgmt', jiraTicketId: 'DEAL-602', message: 'feat(dealer): DEAL-602 multi-site parent/child hierarchy',       author: 'frank', timestamp: '2026-12-19T14:00:00Z' },

  // account-servicing
  { sha: 'b4c5d6e', serviceId: 'svc-account-servicing', jiraTicketId: 'CORE-301', message: 'feat(account): CORE-301 balance recalculation batch job',  author: 'grace', timestamp: '2026-12-13T09:00:00Z' },
  { sha: 'c5d6e7f', serviceId: 'svc-account-servicing', jiraTicketId: 'CORE-302', message: 'feat(account): CORE-302 soft-delete account with audit log', author: 'grace',timestamp: '2026-12-16T10:30:00Z' },

  // evs
  { sha: 'd6e7f8a', serviceId: 'svc-evs', jiraTicketId: 'EVS-401', message: 'feat(evs): EVS-401 charging session telemetry ingestion pipeline',       author: 'heidi', timestamp: '2026-12-16T14:00:00Z' },
  { sha: 'e7f8a9b', serviceId: 'svc-evs', jiraTicketId: 'EVS-402', message: 'feat(evs): EVS-402 Redis cache layer for tariff rate lookups',           author: 'heidi', timestamp: '2026-12-18T13:00:00Z' },

  // communications
  { sha: 'f8a9b0c', serviceId: 'svc-communications', jiraTicketId: 'COMMS-501', message: 'feat(comms): COMMS-501 SMS delivery receipt webhook handler', author: 'ivan',  timestamp: '2026-12-15T11:00:00Z' },
  { sha: 'a9b0c1d', serviceId: 'svc-communications', jiraTicketId: 'COMMS-502', message: 'feat(comms): COMMS-502 bulk notification rate limiter',       author: 'ivan',  timestamp: '2026-12-18T10:00:00Z' },

  // Cross-service tickets — one ticket, multiple services (promote atomically)
  // ORCH-203: distributed tracing across 3 services
  { sha: 'b1c2d30', serviceId: 'svc-orchestrator',     jiraTicketId: 'ORCH-203', message: 'feat(orch): ORCH-203 propagate W3C trace context',           author: 'eve',   timestamp: '2026-12-19T12:00:00Z' },
  { sha: 'b1c2d31', serviceId: 'svc-api-facade',       jiraTicketId: 'ORCH-203', message: 'feat(api-facade): ORCH-203 emit trace headers downstream', author: 'bob',   timestamp: '2026-12-19T12:30:00Z' },
  { sha: 'b1c2d32', serviceId: 'svc-communications',   jiraTicketId: 'ORCH-203', message: 'feat(comms): ORCH-203 record spans for outbound sends',    author: 'ivan',  timestamp: '2026-12-19T13:00:00Z' },
  // CORE-303: account-id format migration across 4 services
  { sha: 'e4f5a60', serviceId: 'svc-account-servicing', jiraTicketId: 'CORE-303', message: 'feat(account): CORE-303 widen account id to ULID',         author: 'grace', timestamp: '2026-12-20T09:00:00Z' },
  { sha: 'e4f5a61', serviceId: 'svc-orchestrator',     jiraTicketId: 'CORE-303', message: 'feat(orch): CORE-303 accept ULID account ids',             author: 'eve',   timestamp: '2026-12-20T09:30:00Z' },
  { sha: 'e4f5a62', serviceId: 'svc-dealer-mgmt',      jiraTicketId: 'CORE-303', message: 'feat(dealer): CORE-303 map legacy ids to ULID',            author: 'frank', timestamp: '2026-12-20T10:00:00Z' },
  { sha: 'e4f5a63', serviceId: 'svc-evs',              jiraTicketId: 'CORE-303', message: 'feat(evs): CORE-303 store ULID on charging sessions',       author: 'heidi', timestamp: '2026-12-20T10:30:00Z' },
]

// Environment snapshots — which commits have reached each environment
export const INITIAL_ENV_SNAPSHOTS: EnvSnapshot[] = [
  {
    environment: 'dev',
    services: [
      { serviceId: 'svc-ffc-ui',            commitShas: ['a1b2c3d', 'b2c3d4e', 'c3d4e5f'], isHeld: false },
      { serviceId: 'svc-api-facade',         commitShas: ['d4e5f6a', 'e5f6a7b', 'aa11bb2', 'b1c2d31'], isHeld: false },
      { serviceId: 'svc-admin-facade',       commitShas: ['f6a7b8c', 'a7b8c9d', 'cc33dd4'], isHeld: false },
      { serviceId: 'svc-admin-scheduler',    commitShas: ['b8c9d0e', 'c9d0e1f'],            isHeld: false },
      { serviceId: 'svc-orchestrator',       commitShas: ['d0e1f2a', 'e1f2a3b', 'b1c2d30', 'e4f5a61'], isHeld: false },
      { serviceId: 'svc-dealer-mgmt',        commitShas: ['f2a3b4c', 'a3b4c5d', 'e4f5a62'], isHeld: false },
      { serviceId: 'svc-account-servicing',  commitShas: ['b4c5d6e', 'c5d6e7f', 'e4f5a60'], isHeld: false },
      { serviceId: 'svc-evs',               commitShas: ['d6e7f8a', 'e7f8a9b', 'e4f5a63'], isHeld: false },
      { serviceId: 'svc-communications',     commitShas: ['f8a9b0c', 'a9b0c1d', 'b1c2d32'], isHeld: false },
    ],
  },
  {
    environment: 'test',
    services: [
      { serviceId: 'svc-ffc-ui',            commitShas: ['a1b2c3d'],                        isHeld: false },
      { serviceId: 'svc-api-facade',         commitShas: ['d4e5f6a'],                        isHeld: false },
      { serviceId: 'svc-admin-facade',       commitShas: ['f6a7b8c'],                        isHeld: false },
      { serviceId: 'svc-admin-scheduler',    commitShas: ['b8c9d0e'],                        isHeld: false },
      { serviceId: 'svc-orchestrator',       commitShas: ['d0e1f2a', 'e1f2a3b'],            isHeld: false },
      { serviceId: 'svc-dealer-mgmt',        commitShas: ['f2a3b4c'],                        isHeld: false },
      { serviceId: 'svc-account-servicing',  commitShas: ['b4c5d6e', 'c5d6e7f'],            isHeld: false },
      { serviceId: 'svc-evs',               commitShas: ['d6e7f8a'],                        isHeld: false },
      { serviceId: 'svc-communications',     commitShas: ['f8a9b0c'],                        isHeld: false },
    ],
  },
  {
    environment: 'qa',
    services: [
      { serviceId: 'svc-ffc-ui',            commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-api-facade',         commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-admin-facade',       commitShas: ['f6a7b8c'],                        isHeld: false },
      { serviceId: 'svc-admin-scheduler',    commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-orchestrator',       commitShas: ['d0e1f2a'],                        isHeld: false },
      { serviceId: 'svc-dealer-mgmt',        commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-account-servicing',  commitShas: ['b4c5d6e'],                        isHeld: false },
      { serviceId: 'svc-evs',               commitShas: ['d6e7f8a'],                        isHeld: false },
      { serviceId: 'svc-communications',     commitShas: ['f8a9b0c'],                        isHeld: false },
    ],
  },
  {
    environment: 'production',
    services: [
      { serviceId: 'svc-ffc-ui',            commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-api-facade',         commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-admin-facade',       commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-admin-scheduler',    commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-orchestrator',       commitShas: ['d0e1f2a'],                        isHeld: false },
      { serviceId: 'svc-dealer-mgmt',        commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-account-servicing',  commitShas: ['b4c5d6e'],                        isHeld: false },
      { serviceId: 'svc-evs',               commitShas: [],                                 isHeld: false },
      { serviceId: 'svc-communications',     commitShas: ['f8a9b0c'],                        isHeld: false },
    ],
  },
]

export const NEXT_RELEASE_TRAIN: ReleaseTrain = {
  scheduledAt: '2026-12-23T14:00:00Z',
  label: 'Train #47',
}

export function getPendingPromotions(
  snapshots: EnvSnapshot[],
  fromEnv: 'dev' | 'test' | 'qa',
): string[] {
  const toEnv: Record<string, 'test' | 'qa' | 'production'> = {
    dev: 'test',
    test: 'qa',
    qa: 'production',
  }
  const from = snapshots.find(s => s.environment === fromEnv)
  const to   = snapshots.find(s => s.environment === toEnv[fromEnv])
  if (!from || !to) return []

  return from.services
    .filter(fromSvc => {
      // Held in this env = will not promote out; exclude from pending list
      if (fromSvc.isHeld) return false
      const toSvc = to.services.find(s => s.serviceId === fromSvc.serviceId)
      if (!toSvc) return fromSvc.commitShas.length > 0
      const toSet = new Set(toSvc.commitShas)
      return fromSvc.commitShas.some(sha => !toSet.has(sha))
    })
    .map(s => s.serviceId)
}

export function getStoriesForServiceInEnv(
  serviceId: string,
  snapshot: EnvSnapshot,
): string[] {
  const svcState = snapshot.services.find(s => s.serviceId === serviceId)
  if (!svcState) return []
  const tickets = new Set<string>()
  for (const sha of svcState.commitShas) {
    const commit = COMMITS.find(c => c.sha === sha)
    if (commit) tickets.add(commit.jiraTicketId)
  }
  return [...tickets]
}

export function getDependents(targetServiceId: string): string[] {
  const result = new Set<string>()
  const queue = [targetServiceId]
  while (queue.length) {
    const current = queue.shift()!
    for (const svc of SERVICES) {
      if (svc.dependsOn.includes(current) && !result.has(svc.id)) {
        result.add(svc.id)
        queue.push(svc.id)
      }
    }
  }
  return [...result]
}

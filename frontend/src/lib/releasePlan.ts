import type {
  Commit,
  EnvSnapshot,
  Environment,
  PromotableEnv,
  Service,
} from '../types'
import { ENV_NEXT } from '../types'

/** One service's part in a release item: which commits it contributes, and whether it's held. */
export interface ReleaseServiceLine {
  service: Service
  isHeld: boolean
  commits: Commit[]
}

/**
 * A unit of promotion. By default a Jira ticket is the unit: every service that
 * carries the ticket promotes together (atomically). Commits with no ticket are
 * grouped per service.
 */
export interface ReleaseItem {
  /** Jira ticket id, or null for commits without one. */
  ticketId: string | null
  services: ReleaseServiceLine[]
  /** Touches more than one service — a cross-service dependency. */
  isCrossService: boolean
  /** At least one involved service is held, so the whole ticket is blocked. */
  isBlocked: boolean
  commitCount: number
}

export interface ReleasePlan {
  fromEnv: PromotableEnv
  toEnv: Environment
  items: ReleaseItem[]
  ticketCount: number
  serviceCount: number
  crossServiceCount: number
  blockedCount: number
}

/**
 * Compute what promoting from `fromEnv` to the next environment looks like:
 * the tickets involved, the services each one couples, and which are blocked by
 * a hold. Everything is derived from the env snapshots + the fetched commits.
 */
export function buildReleasePlan(
  fromEnv: PromotableEnv,
  snapshots: EnvSnapshot[],
  services: Service[],
  commitsBySha: Record<string, Commit>,
): ReleasePlan {
  const toEnv = ENV_NEXT[fromEnv] as Environment
  const from = snapshots.find(s => s.environment === fromEnv)
  const to = snapshots.find(s => s.environment === toEnv)

  // groupKey -> item under construction. Real tickets group across services;
  // untracked commits stay scoped to their own service.
  const groups = new Map<string, { ticketId: string | null; lines: Map<string, ReleaseServiceLine> }>()

  for (const service of services) {
    const fromState = from?.services.find(s => s.serviceId === service.id)
    if (!fromState) continue
    const alreadyThere = new Set(to?.services.find(s => s.serviceId === service.id)?.commitShas ?? [])

    const promoting = fromState.commitShas
      .filter(sha => !alreadyThere.has(sha))
      .map(sha => commitsBySha[sha])
      .filter(Boolean) as Commit[]

    for (const commit of promoting) {
      const ticketId = commit.jiraTicketId || null
      const groupKey = ticketId ?? `untracked:${service.id}`
      let group = groups.get(groupKey)
      if (!group) {
        group = { ticketId, lines: new Map() }
        groups.set(groupKey, group)
      }
      let line = group.lines.get(service.id)
      if (!line) {
        line = { service, isHeld: fromState.isHeld, commits: [] }
        group.lines.set(service.id, line)
      }
      line.commits.push(commit)
    }
  }

  const items: ReleaseItem[] = [...groups.values()].map(group => {
    const lines = [...group.lines.values()]
    return {
      ticketId: group.ticketId,
      services: lines,
      isCrossService: lines.length > 1,
      isBlocked: lines.some(l => l.isHeld),
      commitCount: lines.reduce((n, l) => n + l.commits.length, 0),
    }
  })

  // Cross-service dependencies first, then blocked, then by ticket id.
  items.sort((a, b) => {
    if (a.isCrossService !== b.isCrossService) return a.isCrossService ? -1 : 1
    if (a.isBlocked !== b.isBlocked) return a.isBlocked ? -1 : 1
    return (a.ticketId ?? '~').localeCompare(b.ticketId ?? '~')
  })

  const involved = new Set<string>()
  for (const item of items) for (const line of item.services) involved.add(line.service.id)

  return {
    fromEnv,
    toEnv,
    items,
    ticketCount: items.filter(i => i.ticketId !== null).length,
    serviceCount: involved.size,
    crossServiceCount: items.filter(i => i.isCrossService).length,
    blockedCount: items.filter(i => i.isBlocked).length,
  }
}

export interface HoldImpact {
  /** Other services that must also be held (excludes the target). */
  serviceIds: string[]
  /** The shared tickets driving the cascade: ticket id + the services it couples. */
  tickets: { ticketId: string; serviceIds: string[] }[]
}

/**
 * Who else gets held when `targetId` is held in `fromEnv`.
 *
 * A hold is service-level: a held service promotes nothing. Since a ticket must
 * promote atomically across all its services, holding one service holds every
 * service that shares a promoting ticket with it — transitively (a held service
 * blocks its other tickets too). This returns that transitive closure.
 */
export function getHoldImpact(
  fromEnv: PromotableEnv,
  snapshots: EnvSnapshot[],
  services: Service[],
  commitsBySha: Record<string, Commit>,
  targetId: string,
): HoldImpact {
  const plan = buildReleasePlan(fromEnv, snapshots, services, commitsBySha)
  const crossItems = plan.items.filter(i => i.isCrossService && i.ticketId)

  const held = new Set<string>([targetId])
  let changed = true
  while (changed) {
    changed = false
    for (const item of crossItems) {
      const ids = item.services.map(l => l.service.id)
      if (ids.some(id => held.has(id))) {
        for (const id of ids) {
          if (!held.has(id)) {
            held.add(id)
            changed = true
          }
        }
      }
    }
  }

  const tickets = crossItems
    .filter(i => i.services.some(l => held.has(l.service.id)))
    .map(i => ({ ticketId: i.ticketId as string, serviceIds: i.services.map(l => l.service.id) }))

  held.delete(targetId)
  return { serviceIds: [...held], tickets }
}

/** Per-service rollback view: the commits that would need reverting, newest first. */
export function rollbackByService(
  plan: ReleasePlan,
): { service: Service; commits: Commit[] }[] {
  const byService = new Map<string, { service: Service; commits: Commit[] }>()
  for (const item of plan.items) {
    for (const line of item.services) {
      let entry = byService.get(line.service.id)
      if (!entry) {
        entry = { service: line.service, commits: [] }
        byService.set(line.service.id, entry)
      }
      entry.commits.push(...line.commits)
    }
  }
  return [...byService.values()]
}

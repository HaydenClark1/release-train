import { getPendingPromotions } from '../data/mock'
import type { Commit, EnvSnapshot, Environment, PromotableEnv, Service } from '../types'
import { ENVIRONMENTS, ENV_LABELS } from '../types'
import { ServiceCard } from './ServiceCard'
import { cn } from '../lib/utils'

interface Props {
  services: Service[]
  snapshots: EnvSnapshot[]
  commitsBySha: Record<string, Commit>
  onHoldClick: (serviceId: string, fromEnv: PromotableEnv) => void
  onReleaseHold: (serviceId: string, fromEnv: PromotableEnv) => void
}

const ENV_DOT: Record<Environment, string> = {
  dev:        'bg-sky-400',
  test:       'bg-violet-400',
  qa:         'bg-amber-400',
  production: 'bg-brand',
}

const ENV_LABEL_COLOR: Record<Environment, string> = {
  dev:        'text-sky-600 dark:text-sky-400',
  test:       'text-violet-600 dark:text-violet-400',
  qa:         'text-amber-600 dark:text-amber-400',
  production: 'text-brand-dim dark:text-brand',
}

export function EnvironmentBoard({ services, snapshots, commitsBySha, onHoldClick, onReleaseHold }: Props) {
  const pendingIntoTest = new Set(getPendingPromotions(snapshots, 'dev'))
  const pendingIntoQA   = new Set(getPendingPromotions(snapshots, 'test'))
  const pendingIntoProd = new Set(getPendingPromotions(snapshots, 'qa'))

  const pendingMap: Record<Environment, Set<string>> = {
    dev:        new Set(),
    test:       pendingIntoTest,
    qa:         pendingIntoQA,
    production: pendingIntoProd,
  }

  return (
    <div className="flex gap-5 p-6 h-full overflow-x-auto overflow-y-hidden">
      {ENVIRONMENTS.map(env => {
        const snapshot = snapshots.find(s => s.environment === env)!
        const pending  = pendingMap[env]
        const canHold  = env !== 'production'

        const sorted = [...services].sort((a, b) => {
          const aState = snapshot.services.find(s => s.serviceId === a.id)
          const bState = snapshot.services.find(s => s.serviceId === b.id)
          const score = (id: string, state?: typeof aState) => {
            if (state?.isHeld) return 0
            if (pending.has(id)) return 1
            if ((state?.commitShas.length ?? 0) > 0) return 2
            return 3
          }
          return score(a.id, aState) - score(b.id, bState)
        })

        const heldCount    = canHold ? snapshot.services.filter(s => s.isHeld).length : 0
        const pendingCount = [...pending].filter(id => !snapshot.services.find(s => s.serviceId === id)?.isHeld).length

        return (
          <div key={env} className="flex flex-col min-h-0 gap-3 flex-1 min-w-[260px]">
            {/* Column header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={cn('w-2 h-2 rounded-full', ENV_DOT[env])} />
                <span className={cn('text-xs font-semibold uppercase tracking-widest', ENV_LABEL_COLOR[env])}>
                  {ENV_LABELS[env]}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {heldCount > 0 && (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">
                    {heldCount} held
                  </span>
                )}
                {pendingCount > 0 && (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-brand/8 text-brand-dim border border-brand/20 dark:bg-brand/10 dark:text-brand dark:border-brand/20">
                    {pendingCount} pending
                  </span>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-gray-200 dark:bg-dark-border" />

            {/* Cards */}
            <div className="flex flex-col gap-2 flex-1 min-h-0 overflow-y-auto pr-1 -mr-1">
              {sorted.map(service => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  snapshot={snapshot}
                  commitsBySha={commitsBySha}
                  isPending={pending.has(service.id)}
                  canHold={canHold}
                  onHoldClick={id => onHoldClick(id, env as PromotableEnv)}
                  onReleaseHold={id => onReleaseHold(id, env as PromotableEnv)}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

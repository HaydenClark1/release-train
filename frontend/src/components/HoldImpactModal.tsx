import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle, X, Lock, ArrowRight, Share2 } from 'lucide-react'
import { STORIES } from '../data/mock'
import type { Commit, EnvSnapshot, PromotableEnv, Service } from '../types'
import { ENV_LABELS, ENV_NEXT } from '../types'
import { getHoldImpact } from '../lib/releasePlan'
import { Badge } from './Badge'
import { cn } from '../lib/utils'

interface Props {
  holdTarget: { serviceId: string; fromEnv: PromotableEnv } | null
  snapshots: EnvSnapshot[]
  services: Service[]
  commitsBySha: Record<string, Commit>
  onConfirm: (serviceIds: string[]) => void
  onCancel: () => void
}

export function HoldImpactModal({ holdTarget, snapshots, services, commitsBySha, onConfirm, onCancel }: Props) {
  const open = holdTarget !== null
  const service = services.find(s => s.id === holdTarget?.serviceId)
  const fromEnv = holdTarget?.fromEnv
  const nextEnv = fromEnv ? ENV_NEXT[fromEnv] : undefined

  if (!service || !fromEnv || !nextEnv) return null

  const impact = getHoldImpact(fromEnv, snapshots, services, commitsBySha, service.id)
  const coupled = impact.serviceIds
    .map(id => services.find(s => s.id === id))
    .filter(Boolean) as Service[]
  // All services that will be held, including the one the user clicked.
  const allHeld = [service.id, ...impact.serviceIds]

  // For each coupled service, the shared ticket(s) that drag it along.
  const ticketsForService = (id: string) =>
    impact.tickets.filter(t => t.serviceIds.includes(id)).map(t => t.ticketId)

  return (
    <Dialog.Root open={open} onOpenChange={o => { if (!o) onCancel() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/30 dark:bg-black/60 backdrop-blur-[2px] z-40" />
        <Dialog.Content className={cn(
          'fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
          'w-full max-w-[480px] rounded-2xl p-6 shadow-2xl focus:outline-none',
          'bg-white border border-gray-200 dark:bg-dark-800 dark:border-dark-border',
        )}>
          {/* Header */}
          <div className="flex items-start justify-between mb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
                  <AlertTriangle size={13} className="text-amber-600 dark:text-amber-400" />
                </div>
                <Dialog.Title className="font-semibold text-[15px] text-ink dark:text-white">
                  Confirm hold
                </Dialog.Title>
              </div>
              <div className="flex items-center gap-1.5 pl-8 text-xs text-gray-400 dark:text-gray-500">
                <span className="font-medium text-gray-600 dark:text-gray-300">{service.name}</span>
                <span className="font-semibold text-gray-300 dark:text-gray-600">·</span>
                <span>{ENV_LABELS[fromEnv]}</span>
                <ArrowRight size={11} className="text-amber-500" />
                <span>{ENV_LABELS[nextEnv]}</span>
                <span className="ml-1 text-amber-600 dark:text-amber-400 font-medium">will be blocked</span>
              </div>
            </div>
            <button
              onClick={onCancel}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:text-gray-600 dark:hover:text-gray-300 dark:hover:bg-dark-600 transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5 leading-relaxed">
            {coupled.length === 0 ? (
              <>No other services share a ticket with <span className="text-ink dark:text-white font-medium">{service.name}</span> in this promotion, so only it will be held.</>
            ) : (
              <>
                <span className="text-ink dark:text-white font-medium">{service.name}</span> shares tickets with other services. Because a ticket promotes atomically, those services must be held together.
              </>
            )}
          </p>

          {/* Services that will also be held */}
          <section className="mb-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2.5">
              Will also be held ({coupled.length})
            </h3>
            {coupled.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-600 italic">No other services will be held.</p>
            ) : (
              <ul className="space-y-1.5">
                {coupled.map(svc => (
                  <li key={svc.id} className="flex items-center gap-2.5 text-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" />
                    <span className="text-ink dark:text-gray-200 font-medium">{svc.name}</span>
                    <span className="flex items-center gap-1 text-gray-400 dark:text-gray-500 text-xs">
                      <Share2 size={10} />
                      shares {ticketsForService(svc.id).join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Shared tickets causing the cascade */}
          {impact.tickets.length > 0 && (
            <section className="mb-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2.5">
                Shared tickets blocked ({impact.tickets.length})
              </h3>
              <ul className="space-y-2">
                {impact.tickets.map(t => {
                  const story = STORIES.find(s => s.id === t.ticketId)
                  return (
                    <li key={t.ticketId} className="flex items-center gap-2 text-sm">
                      <Badge variant={story?.priority === 'critical' ? 'danger' : story?.priority === 'high' ? 'warning' : 'default'}>
                        {t.ticketId}
                      </Badge>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        {t.serviceIds.length} services
                      </span>
                      {story && (
                        <span className="text-gray-600 dark:text-gray-300 truncate text-[13px]">{story.title}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {/* Actions */}
          <div className="flex gap-2.5 justify-end pt-4 border-t border-gray-100 dark:border-dark-border">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-dark-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => onConfirm(allHeld)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors',
                'bg-amber-500 hover:bg-amber-600 text-white shadow-sm',
                'dark:bg-amber-500/20 dark:hover:bg-amber-500/30 dark:text-amber-300 dark:border dark:border-amber-500/30 dark:shadow-none',
              )}
            >
              <Lock size={12} />
              Hold {allHeld.length} service{allHeld.length > 1 ? 's' : ''}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

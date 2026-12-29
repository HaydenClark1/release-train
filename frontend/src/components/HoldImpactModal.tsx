import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle, X, Lock, ArrowRight } from 'lucide-react'
import { SERVICES, STORIES, getDependents, getStoriesForServiceInEnv } from '../data/mock'
import type { EnvSnapshot, PromotableEnv } from '../types'
import { ENV_LABELS, ENV_NEXT } from '../types'
import { Badge } from './Badge'
import { cn } from '../lib/utils'

interface Props {
  holdTarget: { serviceId: string; fromEnv: PromotableEnv } | null
  snapshots: EnvSnapshot[]
  onConfirm: (serviceId: string) => void
  onCancel: () => void
}

export function HoldImpactModal({ holdTarget, snapshots, onConfirm, onCancel }: Props) {
  const open = holdTarget !== null
  const service = SERVICES.find(s => s.id === holdTarget?.serviceId)
  const dependents = holdTarget ? getDependents(holdTarget.serviceId) : []
  const fromEnv = holdTarget?.fromEnv
  const nextEnv = fromEnv ? ENV_NEXT[fromEnv] : undefined

  // Stories that would be blocked — those in the from-env snapshot tied to affected services
  const affectedServiceIds = holdTarget ? [holdTarget.serviceId, ...dependents] : []
  const fromSnapshot = snapshots.find(s => s.environment === fromEnv)
  const blockedStoryIds = new Set<string>()
  if (fromSnapshot) {
    for (const svcId of affectedServiceIds) {
      for (const ticket of getStoriesForServiceInEnv(svcId, fromSnapshot)) {
        blockedStoryIds.add(ticket)
      }
    }
  }
  const blockedStories = STORIES.filter(s => blockedStoryIds.has(s.id))

  if (!service || !fromEnv || !nextEnv) return null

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
                  Hold Impact
                </Dialog.Title>
              </div>
              {/* Promotion arrow — shows exactly what will be blocked */}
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
            Promotions from lower environments into{' '}
            <span className="text-ink dark:text-white font-medium">{ENV_LABELS[fromEnv]}</span>{' '}
            continue as normal — only the{' '}
            <span className="text-ink dark:text-white font-medium">
              {ENV_LABELS[fromEnv]} → {ENV_LABELS[nextEnv]}
            </span>{' '}
            step is blocked.
          </p>

          {/* Dependent services */}
          <section className="mb-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2.5">
              Also held ({dependents.length})
            </h3>
            {dependents.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-600 italic">No other services will be held.</p>
            ) : (
              <ul className="space-y-1.5">
                {dependents.map(id => {
                  const svc = SERVICES.find(s => s.id === id)!
                  return (
                    <li key={id} className="flex items-center gap-2.5 text-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 shrink-0" />
                      <span className="text-ink dark:text-gray-200 font-medium">{svc.name}</span>
                      <span className="text-gray-400 dark:text-gray-500 text-xs">depends on {service.name}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Blocked stories */}
          <section className="mb-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2.5">
              Stories that won't reach {ENV_LABELS[nextEnv]} ({blockedStories.length})
            </h3>
            {blockedStories.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-600 italic">No stories will be blocked.</p>
            ) : (
              <ul className="space-y-2">
                {blockedStories.map(story => (
                  <li key={story.id} className="flex items-center gap-2 text-sm">
                    <Badge variant={story.priority === 'critical' ? 'danger' : story.priority === 'high' ? 'warning' : 'muted'}>
                      {story.id}
                    </Badge>
                    <span className="text-gray-600 dark:text-gray-300 truncate text-[13px]">{story.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Actions */}
          <div className="flex gap-2.5 justify-end pt-4 border-t border-gray-100 dark:border-dark-border">
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-dark-600 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => onConfirm(holdTarget!.serviceId)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors',
                'bg-amber-500 hover:bg-amber-600 text-white shadow-sm',
                'dark:bg-amber-500/20 dark:hover:bg-amber-500/30 dark:text-amber-300 dark:border dark:border-amber-500/30 dark:shadow-none',
              )}
            >
              <Lock size={12} />
              Hold {ENV_LABELS[fromEnv]} → {ENV_LABELS[nextEnv]}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

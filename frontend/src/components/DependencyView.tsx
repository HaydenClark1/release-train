import { useState } from 'react'
import {
  Share2, Lock, GitCommit, ChevronDown, ChevronUp, ArrowRight,
  RotateCcw, Ticket, type LucideIcon,
} from 'lucide-react'
import { TEAMS, STORIES } from '../data/mock'
import type { Commit, EnvSnapshot, PromotableEnv, Service } from '../types'
import { ENV_LABELS, ENV_NEXT } from '../types'
import { buildReleasePlan, rollbackByService, type ReleaseItem } from '../lib/releasePlan'
import { Badge } from './Badge'
import { cn } from '../lib/utils'

interface Props {
  services: Service[]
  snapshots: EnvSnapshot[]
  commitsBySha: Record<string, Commit>
}

const STAGES: PromotableEnv[] = ['dev', 'test', 'qa']

function teamColor(teamId?: string): string {
  return TEAMS.find(t => t.id === teamId)?.color ?? '#9ca3af'
}

/** Strip a conventional-commit prefix ("feat(x): ") and keep the first line. */
function commitSummary(message: string): string {
  const firstLine = message.split('\n')[0]
  return firstLine.replace(/^\w+(\([^)]*\))?!?:\s*/, '') || firstLine
}

function itemKey(item: ReleaseItem): string {
  return item.ticketId ?? `untracked:${item.services[0]?.service.id ?? '?'}`
}

export function DependencyView({ services, snapshots, commitsBySha }: Props) {
  // Open on the first stage that has something to promote, so the tab isn't empty.
  const [fromEnv, setFromEnv] = useState<PromotableEnv>(
    () => STAGES.find(s => buildReleasePlan(s, snapshots, services, commitsBySha).items.length > 0) ?? 'qa',
  )
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [showRollback, setShowRollback] = useState(false)

  const plan = buildReleasePlan(fromEnv, snapshots, services, commitsBySha)
  const rollback = rollbackByService(plan)

  function toggle(key: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  return (
    <div className="p-6 space-y-5 max-w-5xl mx-auto">
      {/* Promotion selector */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-gray-200 dark:border-dark-border overflow-hidden">
          {STAGES.map(stage => (
            <button
              key={stage}
              onClick={() => setFromEnv(stage)}
              className={cn(
                'px-3.5 py-1.5 text-xs font-medium transition-colors flex items-center gap-1.5',
                stage !== STAGES[0] && 'border-l border-gray-200 dark:border-dark-border',
                fromEnv === stage
                  ? 'bg-brand text-white'
                  : 'bg-white dark:bg-dark-800 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200',
              )}
            >
              {ENV_LABELS[stage]}
              <ArrowRight size={11} className={fromEnv === stage ? 'opacity-80' : 'opacity-50'} />
              {ENV_LABELS[ENV_NEXT[stage]!]}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-400 dark:text-gray-500">
          Showing what promotes from <span className="font-medium text-gray-600 dark:text-gray-300">{ENV_LABELS[fromEnv]}</span> into <span className="font-medium text-gray-600 dark:text-gray-300">{ENV_LABELS[plan.toEnv]}</span>
        </span>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat icon={Ticket} label="Tickets" value={plan.ticketCount} />
        <Stat icon={GitCommit} label="Services" value={plan.serviceCount} />
        <Stat icon={Share2} label="Cross-service" value={plan.crossServiceCount} tone={plan.crossServiceCount > 0 ? 'brand' : 'muted'} />
        <Stat icon={Lock} label="Blocked" value={plan.blockedCount} tone={plan.blockedCount > 0 ? 'warn' : 'muted'} />
      </div>

      {/* Items */}
      {plan.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 dark:border-dark-border p-10 text-center text-sm text-gray-400 dark:text-gray-500">
          Nothing pending to promote from {ENV_LABELS[fromEnv]} to {ENV_LABELS[plan.toEnv]}.
        </div>
      ) : (
        <div className="space-y-3">
          {plan.items.map(item => {
            const key = itemKey(item)
            const story = item.ticketId ? STORIES.find(s => s.id === item.ticketId) : undefined
            const isOpen = expanded.has(key)
            return (
              <div
                key={key}
                className={cn(
                  'rounded-xl border transition-colors',
                  item.isCrossService
                    ? 'border-brand/30 bg-brand/[0.03] dark:border-brand/25 dark:bg-brand/[0.06]'
                    : 'border-gray-200 bg-white dark:border-dark-border dark:bg-dark-700',
                  item.isBlocked && 'ring-1 ring-amber-300 dark:ring-amber-500/40',
                )}
              >
                <div className="p-4">
                  {/* Title row */}
                  <div className="flex items-start gap-2 flex-wrap">
                    {item.ticketId ? (
                      <Badge variant={story?.priority === 'critical' ? 'danger' : story?.priority === 'high' ? 'warning' : 'default'}>
                        {item.ticketId}
                      </Badge>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                        <GitCommit size={12} /> Untracked
                      </span>
                    )}
                    {story && (
                      <span className="text-[13px] text-gray-700 dark:text-gray-200 flex-1 min-w-0">{story.title}</span>
                    )}
                    <div className="flex items-center gap-1.5 ml-auto">
                      {item.isCrossService && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-brand/10 text-brand-dim border border-brand/20 dark:bg-brand/15 dark:text-brand dark:border-brand/25">
                          <Share2 size={10} /> Shared · {item.services.length}
                        </span>
                      )}
                      {item.isBlocked && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-600 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">
                          <Lock size={10} /> Held
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Services involved */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {item.services.map(line => (
                      <span
                        key={line.service.id}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs border',
                          line.isHeld
                            ? 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-400'
                            : 'bg-white border-gray-200 text-gray-700 dark:bg-dark-800 dark:border-dark-border dark:text-gray-300',
                        )}
                      >
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: teamColor(line.service.teamId) }} />
                        {line.service.name}
                        {line.isHeld && <Lock size={10} className="text-amber-500" />}
                      </span>
                    ))}
                  </div>

                  {/* Dependency / impact note */}
                  {item.isCrossService && (
                    <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      Promotes atomically across {item.services.length} services — holding any one holds the entire ticket.
                    </p>
                  )}

                  {/* Commits toggle */}
                  <button
                    onClick={() => toggle(key)}
                    className="mt-3 inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                  >
                    {isOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    {item.commitCount} commit{item.commitCount > 1 ? 's' : ''}
                  </button>
                </div>

                {isOpen && (
                  <div className="border-t border-gray-100 dark:border-dark-border px-4 py-3 space-y-2 bg-cream dark:bg-dark-800 rounded-b-xl">
                    {item.services.map(line =>
                      line.commits.map(commit => (
                        <div key={commit.sha} className="flex items-start gap-2 text-[11px]">
                          <GitCommit size={11} className="text-gray-300 dark:text-gray-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <span className="font-mono text-gray-400 dark:text-gray-600">{commit.sha.slice(0, 7)}</span>{' '}
                            <span className="text-gray-600 dark:text-gray-300 break-words">{commitSummary(commit.message)}</span>
                            <span className="text-gray-400 dark:text-gray-600"> · {line.service.name}</span>
                          </div>
                        </div>
                      )),
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Rollback plan */}
      {rollback.length > 0 && (
        <div className="rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-700 overflow-hidden">
          <button
            onClick={() => setShowRollback(v => !v)}
            className="w-full flex items-center gap-2 px-4 py-3 text-sm font-medium text-ink dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-dark-600 transition-colors"
          >
            <RotateCcw size={14} className="text-gray-400 dark:text-gray-500" />
            Rollback plan
            <span className="text-xs font-normal text-gray-400 dark:text-gray-500">
              revert these commits per service (newest first)
            </span>
            {showRollback ? <ChevronUp size={14} className="ml-auto text-gray-400" /> : <ChevronDown size={14} className="ml-auto text-gray-400" />}
          </button>
          {showRollback && (
            <div className="border-t border-gray-100 dark:border-dark-border divide-y divide-gray-100 dark:divide-dark-border">
              {rollback.map(entry => (
                <div key={entry.service.id} className="px-4 py-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: teamColor(entry.service.teamId) }} />
                    <span className="text-[13px] font-medium text-ink dark:text-gray-200">{entry.service.name}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{entry.commits.length} to revert</span>
                  </div>
                  <ol className="space-y-1 pl-3 border-l border-gray-200 dark:border-dark-border">
                    {entry.commits.map(commit => (
                      <li key={commit.sha} className="text-[11px] text-gray-500 dark:text-gray-400">
                        <span className="font-mono text-gray-400 dark:text-gray-600">git revert {commit.sha.slice(0, 7)}</span>{' '}
                        <span className="text-gray-400 dark:text-gray-600">— {commitSummary(commit.message)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, tone = 'muted' }: {
  icon: LucideIcon
  label: string
  value: number
  tone?: 'muted' | 'brand' | 'warn'
}) {
  const toneClass = {
    muted: 'text-gray-400 dark:text-gray-500',
    brand: 'text-brand-dim dark:text-brand',
    warn: 'text-amber-600 dark:text-amber-400',
  }[tone]
  return (
    <div className="rounded-xl border border-gray-200 dark:border-dark-border bg-white dark:bg-dark-700 px-4 py-3">
      <div className={cn('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest', toneClass)}>
        <Icon size={12} />
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-ink dark:text-gray-100">{value}</div>
    </div>
  )
}

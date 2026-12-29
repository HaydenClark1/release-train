import { Lock, Unlock, GitCommit, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { TEAMS, STORIES } from '../data/mock'
import type { Service, EnvSnapshot, Commit } from '../types'
import { Badge } from './Badge'
import { cn } from '../lib/utils'

interface Props {
  service: Service
  snapshot: EnvSnapshot
  commitsBySha: Record<string, Commit>
  isPending: boolean
  canHold: boolean
  onHoldClick: (serviceId: string) => void
  onReleaseHold: (serviceId: string) => void
}

const priorityVariant = {
  critical: 'danger' as const,
  high:     'warning' as const,
  medium:   'info' as const,
  low:      'muted' as const,
}

/** Strip a leading conventional-commit prefix ("feat(x): ") and keep line 1. */
function commitSummary(message: string): string {
  const firstLine = message.split('\n')[0]
  return firstLine.replace(/^\w+(\([^)]*\))?!?:\s*/, '') || firstLine
}

export function ServiceCard({ service, snapshot, commitsBySha, isPending, canHold, onHoldClick, onReleaseHold }: Props) {
  const [expanded, setExpanded] = useState(false)
  const team = TEAMS.find(t => t.id === service.teamId)
  const teamColor = team?.color ?? '#9ca3af'
  const svcState = snapshot.services.find(s => s.serviceId === service.id)
  const commitShas = svcState?.commitShas ?? []
  const isHeld = svcState?.isHeld ?? false
  // Resolve the env's commit SHAs against the real commits fetched from the backend.
  const commits = commitShas.map(sha => commitsBySha[sha]).filter(Boolean) as Commit[]
  // Jira tickets referenced by those commits, with priority from known stories.
  const ticketIds = [...new Set(commits.map(c => c.jiraTicketId).filter(Boolean))]
  const hasContent = commitShas.length > 0

  return (
    <div className={cn(
      'rounded-xl border transition-all duration-150 overflow-hidden shrink-0',
      // State-based left accent via box-shadow
      isHeld
        ? 'bg-amber-50 border-amber-200 shadow-[inset_3px_0_0_0_#f59e0b] dark:bg-amber-500/5 dark:border-amber-500/30 dark:shadow-[inset_3px_0_0_0_#d97706]'
        : isPending
          ? 'bg-white border-brand/30 shadow-[inset_3px_0_0_0_var(--color-brand)] dark:bg-dark-700 dark:border-brand/25 dark:shadow-[inset_3px_0_0_0_var(--color-brand)]'
          : hasContent
            ? 'bg-white border-gray-200 shadow-sm dark:bg-dark-700 dark:border-dark-border dark:shadow-none'
            : 'bg-cream-raised border-gray-100 dark:bg-dark-800 dark:border-dark-border opacity-50',
    )}>
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: teamColor }} />
        <span className="text-[13px] font-medium text-ink dark:text-gray-100 flex-1 min-w-0 break-words leading-snug">
          {service.name}
        </span>

        {isPending && !isHeld && (
          <Badge variant="default" className="text-[10px] py-0">next train</Badge>
        )}
        {isHeld && (
          <Badge variant="warning" className="text-[10px] py-0">held</Badge>
        )}

        {canHold && (
          <button
            onClick={() => isHeld ? onReleaseHold(service.id) : onHoldClick(service.id)}
            title={isHeld ? 'Release hold' : 'Hold from next train'}
            className={cn(
              'w-6 h-6 rounded-md flex items-center justify-center transition-colors',
              isHeld
                ? 'text-amber-600 bg-amber-100 hover:bg-amber-200 dark:text-amber-400 dark:bg-amber-500/15 dark:hover:bg-amber-500/25'
                : 'text-gray-300 hover:text-gray-500 hover:bg-gray-100 dark:text-dark-border dark:hover:text-gray-400 dark:hover:bg-dark-600',
            )}
          >
            {isHeld ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
        )}

        {hasContent && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-6 h-6 rounded-md flex items-center justify-center text-gray-300 hover:text-gray-500 hover:bg-gray-100 dark:text-dark-border dark:hover:text-gray-400 dark:hover:bg-dark-600 transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>

      {/* Jira ticket pills, derived from the commits' messages */}
      {ticketIds.length > 0 && (
        <div className="px-3 pb-2.5 flex flex-wrap gap-1">
          {ticketIds.map(ticket => {
            const story = STORIES.find(s => s.id === ticket)
            return (
              <Badge key={ticket} variant={story ? priorityVariant[story.priority] : 'default'}>
                {ticket}
              </Badge>
            )
          })}
        </div>
      )}

      {/* Expanded commits */}
      {expanded && commits.length > 0 && (
        <div className="border-t border-gray-100 dark:border-dark-border px-3 py-2 space-y-2 bg-cream dark:bg-dark-800">
          {commits.map(commit => (
            <div key={commit.sha} className="flex items-start gap-2 text-[11px]">
              <GitCommit size={11} className="text-gray-300 dark:text-gray-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <span className="font-mono text-gray-400 dark:text-gray-600">{commit.sha.slice(0, 7)}</span>
                {' '}
                <span className="text-gray-500 dark:text-gray-400 leading-relaxed break-words">
                  {commitSummary(commit.message)}
                </span>
                {commit.author && (
                  <span className="text-gray-400 dark:text-gray-600"> · {commit.author}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!hasContent && (
        <p className="px-3 pb-2.5 text-[11px] text-gray-400 dark:text-gray-600 italic">no deployments</p>
      )}
    </div>
  )
}

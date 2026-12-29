import { useState } from 'react'
import { ChevronDown, ChevronRight, CheckCircle2, Clock, Circle } from 'lucide-react'
import { STORIES, TEAMS, SERVICES, COMMITS, getStoriesForServiceInEnv } from '../data/mock'
import type { EnvSnapshot, Environment, JiraStory } from '../types'
import { ENVIRONMENTS, ENV_LABELS } from '../types'
import { Badge } from './Badge'
import { cn } from '../lib/utils'

interface Props {
  snapshots: EnvSnapshot[]
}

type StoryEnvStatus = 'deployed' | 'pending' | 'absent'

function getStoryStatusInEnv(storyId: string, env: Environment, snapshots: EnvSnapshot[]): StoryEnvStatus {
  const snapshot = snapshots.find(s => s.environment === env)
  if (!snapshot) return 'absent'
  for (const svcState of snapshot.services) {
    for (const sha of svcState.commitShas) {
      const commit = COMMITS.find(c => c.sha === sha)
      if (commit?.jiraTicketId === storyId) return 'deployed'
    }
  }
  if (env !== 'dev') {
    const devSnap = snapshots.find(s => s.environment === 'dev')
    if (devSnap) {
      for (const svcState of devSnap.services) {
        for (const sha of svcState.commitShas) {
          const commit = COMMITS.find(c => c.sha === sha)
          if (commit?.jiraTicketId === storyId) return 'pending'
        }
      }
    }
  }
  return 'absent'
}

function StatusPill({ status }: { status: StoryEnvStatus }) {
  if (status === 'deployed') {
    return (
      <div className={cn(
        'flex items-center justify-center gap-1 px-2 py-1 rounded text-xs',
        'bg-green-100 border border-green-200 text-green-700',
        'dark:bg-green-500/15 dark:border-green-500/25 dark:text-green-400',
      )}>
        <CheckCircle2 size={11} />
        <span>Deployed</span>
      </div>
    )
  }
  if (status === 'pending') {
    return (
      <div className={cn(
        'flex items-center justify-center gap-1 px-2 py-1 rounded text-xs',
        'bg-amber-100 border border-amber-200 text-amber-700',
        'dark:bg-amber-500/15 dark:border-amber-500/25 dark:text-amber-400',
      )}>
        <Clock size={11} />
        <span>Pending</span>
      </div>
    )
  }
  return (
    <div className={cn(
      'flex items-center justify-center gap-1 px-2 py-1 rounded text-xs',
      'bg-gray-100 border border-gray-200 text-gray-400',
      'dark:bg-white/5 dark:border-white/10 dark:text-gray-600',
    )}>
      <Circle size={11} />
      <span>—</span>
    </div>
  )
}

function StoryRow({ story, snapshots }: { story: JiraStory; snapshots: EnvSnapshot[] }) {
  const [expanded, setExpanded] = useState(false)
  const team = TEAMS.find(t => t.id === story.teamId)!

  const devSnap = snapshots.find(s => s.environment === 'dev')!
  const servicesWithStory = SERVICES.filter(svc =>
    getStoriesForServiceInEnv(svc.id, devSnap).includes(story.id),
  )

  const priorityVariant = {
    critical: 'danger' as const,
    high:     'warning' as const,
    medium:   'info' as const,
    low:      'muted' as const,
  }

  return (
    <>
      <tr
        className={cn(
          'border-b border-gray-100 dark:border-white/5 cursor-pointer transition-colors',
          'hover:bg-gray-50 dark:hover:bg-white/[0.02]',
        )}
        onClick={() => setExpanded(e => !e)}
      >
        <td className="px-4 py-3 w-8">
          {expanded
            ? <ChevronDown size={13} className="text-gray-400 dark:text-gray-500" />
            : <ChevronRight size={13} className="text-gray-400 dark:text-gray-500" />
          }
        </td>
        <td className="px-2 py-3 whitespace-nowrap">
          <Badge variant={priorityVariant[story.priority]}>{story.id}</Badge>
        </td>
        <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-200 max-w-xs truncate">
          {story.title}
        </td>
        <td className="px-4 py-3">
          <span
            className="text-xs font-medium px-2 py-0.5 rounded"
            style={{ backgroundColor: team.color + '20', color: team.color }}
          >
            {team.name}
          </span>
        </td>
        {ENVIRONMENTS.map(env => (
          <td key={env} className="px-3 py-3 text-center">
            <StatusPill status={getStoryStatusInEnv(story.id, env, snapshots)} />
          </td>
        ))}
      </tr>

      {expanded && (
        <tr className="border-b border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-gray-900/60">
          <td colSpan={4 + ENVIRONMENTS.length + 1} className="px-8 py-3">
            <div className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2 font-semibold">
              Services carrying this story
            </div>
            <div className="flex flex-wrap gap-2">
              {servicesWithStory.length === 0 && (
                <span className="text-sm text-gray-400 dark:text-gray-600 italic">No services found</span>
              )}
              {servicesWithStory.map(svc => {
                const svcTeam = TEAMS.find(t => t.id === svc.teamId)!
                return (
                  <div
                    key={svc.id}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm',
                      'bg-white border border-gray-200 dark:bg-white/5 dark:border-white/10',
                    )}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: svcTeam.color }} />
                    <span className="text-gray-800 dark:text-gray-200">{svc.name}</span>
                    <span className="text-gray-400 dark:text-gray-500 text-xs">{svcTeam.name}</span>
                  </div>
                )
              })}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

type FilterTeam = string | 'all'
type FilterStatus = 'all' | 'deployed' | 'pending'

export function StoryView({ snapshots }: Props) {
  const [filterTeam, setFilterTeam] = useState<FilterTeam>('all')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')

  const filtered = STORIES.filter(story => {
    if (filterTeam !== 'all' && story.teamId !== filterTeam) return false
    if (filterStatus !== 'all') {
      const statuses = ENVIRONMENTS.map(env => getStoryStatusInEnv(story.id, env, snapshots))
      if (filterStatus === 'deployed' && !statuses.includes('deployed')) return false
      if (filterStatus === 'pending'  && !statuses.includes('pending'))  return false
    }
    return true
  })

  const selectClass = cn(
    'rounded-lg px-3 py-1.5 text-sm border focus:outline-none focus:ring-1 focus:ring-green-500 transition-colors',
    'bg-white border-gray-200 text-gray-700',
    'dark:bg-gray-800 dark:border-white/10 dark:text-gray-300',
  )

  return (
    <div className="p-6 overflow-auto">
      <div className="flex items-center gap-3 mb-4">
        <select className={selectClass} value={filterTeam} onChange={e => setFilterTeam(e.target.value)}>
          <option value="all">All Teams</option>
          {TEAMS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <select className={selectClass} value={filterStatus} onChange={e => setFilterStatus(e.target.value as FilterStatus)}>
          <option value="all">All Statuses</option>
          <option value="deployed">Has Deployed</option>
          <option value="pending">Has Pending</option>
        </select>
        <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{filtered.length} stories</span>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-white/10 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-white/10">
              <th className="w-8" />
              <th className="px-2 py-3 text-xs text-gray-500 dark:text-gray-500 font-semibold uppercase tracking-widest">Ticket</th>
              <th className="px-4 py-3 text-xs text-gray-500 dark:text-gray-500 font-semibold uppercase tracking-widest">Title</th>
              <th className="px-4 py-3 text-xs text-gray-500 dark:text-gray-500 font-semibold uppercase tracking-widest">Team</th>
              {ENVIRONMENTS.map(env => (
                <th key={env} className="px-3 py-3 text-xs text-gray-500 dark:text-gray-500 font-semibold uppercase tracking-widest text-center">
                  {ENV_LABELS[env]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(story => (
              <StoryRow key={story.id} story={story} snapshots={snapshots} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

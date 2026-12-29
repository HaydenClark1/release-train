import { useEffect, useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { LayoutGrid, List, Workflow } from 'lucide-react'
import { AppHeader } from './components/AppHeader'
import { EnvironmentBoard } from './components/EnvironmentBoard'
import { StoryView } from './components/StoryView'
import { DependencyView } from './components/DependencyView'
import { HoldImpactModal } from './components/HoldImpactModal'
import { INITIAL_ENV_SNAPSHOTS, SERVICES as MOCK_SERVICES, COMMITS as MOCK_COMMITS } from './data/mock'
import { fetchEnvironments, fetchServices, fetchAllCommits, type ServiceRef, type ServiceCommits } from './data/api'
import type { Commit, EnvSnapshot, PromotableEnv, Service } from './types'
import { cn } from './lib/utils'

type HoldTarget = { serviceId: string; fromEnv: PromotableEnv } | null

/** Map a backend ServiceRef onto the frontend's richer Service shape. */
function toService(s: ServiceRef): Service {
  return { id: s.id, name: s.name, teamId: s.teamId ?? '', dependsOn: s.dependsOn ?? [] }
}

/** Index commits by SHA so cards can resolve the SHAs in an env snapshot. */
function indexCommits(groups: ServiceCommits[]): Record<string, Commit> {
  const map: Record<string, Commit> = {}
  for (const group of groups) {
    for (const commit of group.commits) map[commit.sha] = commit
  }
  return map
}

/** Build the commit-by-sha map from the bundled mock commits. */
function mockCommitsBySha(): Record<string, Commit> {
  return Object.fromEntries(MOCK_COMMITS.map(c => [c.sha, c]))
}

export default function App() {
  const [isDark, setIsDark] = useState(true)
  // "Demo data" uses the bundled mock and never calls the backend / Bitbucket.
  const [useMock, setUseMock] = useState(() => localStorage.getItem('rt-data-source') === 'mock')
  const [snapshots, setSnapshots] = useState<EnvSnapshot[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [commitsBySha, setCommitsBySha] = useState<Record<string, Commit>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [holdTarget, setHoldTarget] = useState<HoldTarget>(null)

  // Load data whenever the source changes. Demo mode resolves synchronously from
  // the bundled mock; live mode fetches from the backend, falling back to mock.
  useEffect(() => {
    if (useMock) {
      setSnapshots(INITIAL_ENV_SNAPSHOTS)
      setServices(MOCK_SERVICES)
      setCommitsBySha(mockCommitsBySha())
      setError(null)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    Promise.all([fetchEnvironments(), fetchServices(), fetchAllCommits()])
      .then(([envs, svcs, commitGroups]) => {
        if (cancelled) return
        setSnapshots(envs)
        setServices(svcs.map(toService))
        setCommitsBySha(indexCommits(commitGroups))
        setError(null)
      })
      .catch((err: Error) => {
        if (cancelled) return
        setError(err.message)
        setSnapshots(INITIAL_ENV_SNAPSHOTS)
        setServices(MOCK_SERVICES)
        setCommitsBySha(mockCommitsBySha())
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [useMock])

  function toggleDataSource() {
    setUseMock(prev => {
      const next = !prev
      localStorage.setItem('rt-data-source', next ? 'mock' : 'live')
      return next
    })
  }

  function handleHoldClick(serviceId: string, fromEnv: PromotableEnv) {
    setHoldTarget({ serviceId, fromEnv })
  }

  // The modal has already resolved the full set of services to hold (the target
  // plus every service coupled to it by a shared ticket) and the PO approved it.
  function handleHoldConfirm(serviceIds: string[]) {
    if (!holdTarget) return
    const { fromEnv } = holdTarget
    const toHold = new Set(serviceIds)
    setSnapshots(prev =>
      prev.map(snap => ({
        ...snap,
        // Only hold in the specific source environment — lower envs still promote normally
        services: snap.services.map(svc =>
          toHold.has(svc.serviceId) && snap.environment === fromEnv
            ? { ...svc, isHeld: true }
            : svc,
        ),
      })),
    )
    setHoldTarget(null)
  }

  function handleReleaseHold(serviceId: string, fromEnv: PromotableEnv) {
    setSnapshots(prev =>
      prev.map(snap => ({
        ...snap,
        services: snap.services.map(svc =>
          svc.serviceId === serviceId && snap.environment === fromEnv
            ? { ...svc, isHeld: false }
            : svc,
        ),
      })),
    )
  }

  return (
    <div className={cn(isDark && 'dark')}>
      <div className="flex flex-col h-screen bg-cream dark:bg-dark-900 text-ink dark:text-gray-100 transition-colors duration-200">
        <AppHeader
          isDark={isDark}
          onToggleTheme={() => setIsDark(d => !d)}
          useMock={useMock}
          onToggleDataSource={toggleDataSource}
        />

        <Tabs.Root defaultValue="environments" className="flex flex-col flex-1 min-h-0">
          <div className="bg-white dark:bg-dark-800 border-b border-gray-200/80 dark:border-dark-border px-6">
            <Tabs.List className="flex gap-0 -mb-px">
              <TabTrigger value="environments" icon={<LayoutGrid size={13} />}>Environments</TabTrigger>
              <TabTrigger value="stories" icon={<List size={13} />}>Story Pipeline</TabTrigger>
              <TabTrigger value="release" icon={<Workflow size={13} />}>Release Plan</TabTrigger>
            </Tabs.List>
          </div>

          {error && (
            <div className="px-6 py-2 text-xs text-amber-700 bg-amber-50 border-b border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20">
              Couldn't reach the backend ({error}) — showing sample data.
            </div>
          )}

          <Tabs.Content value="environments" className="flex-1 min-h-0 overflow-hidden">
            {loading ? (
              <LoadingState />
            ) : (
              <EnvironmentBoard
                services={services}
                snapshots={snapshots}
                commitsBySha={commitsBySha}
                onHoldClick={handleHoldClick}
                onReleaseHold={handleReleaseHold}
              />
            )}
          </Tabs.Content>

          <Tabs.Content value="stories" className="flex-1 min-h-0 overflow-auto">
            {loading ? <LoadingState /> : <StoryView snapshots={snapshots} />}
          </Tabs.Content>

          <Tabs.Content value="release" className="flex-1 min-h-0 overflow-auto">
            {loading ? (
              <LoadingState />
            ) : (
              <DependencyView services={services} snapshots={snapshots} commitsBySha={commitsBySha} />
            )}
          </Tabs.Content>
        </Tabs.Root>

        <HoldImpactModal
          holdTarget={holdTarget}
          snapshots={snapshots}
          services={services}
          commitsBySha={commitsBySha}
          onConfirm={handleHoldConfirm}
          onCancel={() => setHoldTarget(null)}
        />
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-gray-400 dark:text-gray-500">
      Loading deployment state…
    </div>
  )
}

function TabTrigger({ value, icon, children }: { value: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Tabs.Trigger
      value={value}
      className={cn(
        'flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all duration-150',
        'border-transparent text-gray-400 dark:text-gray-500',
        'hover:text-gray-700 dark:hover:text-gray-300',
        'data-[state=active]:border-brand data-[state=active]:text-brand dark:data-[state=active]:text-brand',
      )}
    >
      {icon}
      {children}
    </Tabs.Trigger>
  )
}

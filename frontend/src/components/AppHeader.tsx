import { Train, Clock, Sun, Moon, Database, FlaskConical } from 'lucide-react'
import { NEXT_RELEASE_TRAIN } from '../data/mock'
import { cn } from '../lib/utils'

interface Props {
  isDark: boolean
  onToggleTheme: () => void
  useMock: boolean
  onToggleDataSource: () => void
}

function useCountdown(target: string) {
  const diff = new Date(target).getTime() - Date.now()
  if (diff <= 0) return 'Departed'
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  return `${h}h ${m}m`
}

export function AppHeader({ isDark, onToggleTheme, useMock, onToggleDataSource }: Props) {
  const countdown = useCountdown(NEXT_RELEASE_TRAIN.scheduledAt)

  return (
    <header className={cn(
      'shrink-0 px-6 h-14 flex items-center justify-between',
      'bg-white dark:bg-dark-800',
      'border-b border-gray-200/80 dark:border-dark-border',
      'shadow-sm dark:shadow-none',
    )}>
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg bg-brand flex items-center justify-center shadow-sm">
          <Train size={15} className="text-white" strokeWidth={2.5} />
        </div>
        <span className="font-semibold text-[15px] tracking-tight text-ink dark:text-white">
          Release Train
        </span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* Data source toggle: Live (backend/Bitbucket) vs Demo (local mock) */}
        <button
          onClick={onToggleDataSource}
          title={useMock ? 'Using demo data — click for live data' : 'Using live data — click for demo data'}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
            useMock
              ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 dark:bg-amber-500/10 dark:border-amber-500/25 dark:text-amber-400'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-400',
          )}
        >
          {useMock ? <FlaskConical size={12} /> : <Database size={12} />}
          {useMock ? 'Demo data' : 'Live data'}
        </button>

        {/* Next train chip */}
        <div className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium',
          'bg-cream-raised dark:bg-dark-700',
          'border border-gray-200 dark:border-dark-border',
          'text-gray-500 dark:text-gray-400',
        )}>
          <Clock size={12} className="text-amber-500" />
          <span>
            <span className="text-amber-600 dark:text-amber-400">{NEXT_RELEASE_TRAIN.label}</span>
            <span className="mx-1.5 text-gray-300 dark:text-gray-600">·</span>
            <span className="text-ink dark:text-white font-semibold">{countdown}</span>
          </span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={onToggleTheme}
          title={isDark ? 'Light mode' : 'Dark mode'}
          className={cn(
            'w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
            'text-gray-400 hover:text-gray-700 hover:bg-gray-100',
            'dark:text-gray-500 dark:hover:text-gray-200 dark:hover:bg-dark-600',
          )}
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  )
}

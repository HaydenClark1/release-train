import type { EnvSnapshot, Commit } from '../types'

// In dev, requests go to '/api' and Vite proxies them to the backend
// (see vite.config.ts). Override with VITE_API_URL for other environments.
const BASE = import.meta.env.VITE_API_URL ?? '/api'

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) {
    throw new Error(`Request to ${path} failed: ${res.status} ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

/** One service and the Bitbucket repo backing it. Mirrors the backend ServiceRef. */
export interface ServiceRef {
  id: string
  name: string
  repoSlug: string
  teamId?: string
  dependsOn?: string[]
}

/** Commits for a single service, or an error if that repo failed. */
export interface ServiceCommits {
  service: ServiceRef
  commits: Commit[]
  error?: string
}

/** Per-environment deployment snapshots (which commits have reached each env). */
export const fetchEnvironments = () => getJson<EnvSnapshot[]>('/environments')

/** The configured services and their repo slugs. */
export const fetchServices = () => getJson<ServiceRef[]>('/services')

/** Commits for every service, fetched from Bitbucket. */
export const fetchAllCommits = () => getJson<ServiceCommits[]>('/commits')

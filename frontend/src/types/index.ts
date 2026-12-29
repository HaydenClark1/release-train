export type Environment = 'dev' | 'test' | 'qa' | 'production'

export const ENVIRONMENTS: Environment[] = ['dev', 'test', 'qa', 'production']

export const ENV_LABELS: Record<Environment, string> = {
  dev: 'Dev',
  test: 'Test',
  qa: 'QA',
  production: 'Production',
}

export const ENV_NEXT: Partial<Record<Environment, Environment>> = {
  dev: 'test',
  test: 'qa',
  qa: 'production',
}

export type PromotableEnv = Exclude<Environment, 'production'>

export interface Team {
  id: string
  name: string
  color: string
}

export interface Service {
  id: string
  name: string
  teamId: string
  dependsOn: string[]
}

export interface JiraStory {
  id: string
  title: string
  teamId: string
  priority: 'critical' | 'high' | 'medium' | 'low'
}

export interface Commit {
  sha: string
  serviceId: string
  jiraTicketId: string
  message: string
  author: string
  timestamp: string
}

export interface ServiceEnvState {
  serviceId: string
  commitShas: string[]
  isHeld: boolean
}

export interface EnvSnapshot {
  environment: Environment
  services: ServiceEnvState[]
}

export interface ReleaseTrain {
  scheduledAt: string
  label: string
}

export interface HoldImpact {
  targetServiceId: string
  directDependents: string[]
  allAffectedServices: string[]
  blockedStories: string[]
}

/** Shape of an environment YAML file, e.g. environments/dev.yml. */
export interface EnvFileServiceEntry {
  /** The commit SHA currently deployed in this environment (short or full). */
  commit: string;
  /** Whether the service is held from promoting out of this environment. */
  held?: boolean;
}

export interface EnvFile {
  environment: string;
  /** Map of serviceId -> deployment entry. Absent services are not deployed. */
  services: Record<string, EnvFileServiceEntry>;
}

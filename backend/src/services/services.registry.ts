import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SERVICES } from '../config/services.config';
import { ServiceRef } from '../common/types';

/**
 * Single source of truth for the release-train service list, shared by the
 * commits and environments features. Defaults to the built-in list in
 * services.config.ts, overridable at runtime via the SERVICES_JSON env var.
 */
@Injectable()
export class ServicesRegistry {
  private readonly logger = new Logger(ServicesRegistry.name);
  private readonly services: ServiceRef[];

  constructor(private readonly config: ConfigService) {
    this.services = this.load();
  }

  list(): ServiceRef[] {
    return this.services;
  }

  find(id: string): ServiceRef | undefined {
    return this.services.find((s) => s.id === id);
  }

  private load(): ServiceRef[] {
    const raw = this.config.get<string>('SERVICES_JSON');
    if (!raw) return SERVICES;
    try {
      const parsed = JSON.parse(raw) as ServiceRef[];
      if (!Array.isArray(parsed) || parsed.length === 0) return SERVICES;
      return parsed;
    } catch {
      this.logger.error('SERVICES_JSON is not valid JSON; using built-in list.');
      return SERVICES;
    }
  }
}

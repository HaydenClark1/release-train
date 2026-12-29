import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Commit } from '../common/types';
import {
  BitbucketCommit,
  BitbucketPaginated,
} from './bitbucket.types';

const API_BASE = 'https://api.bitbucket.org/2.0';

/** Matches Jira-style ticket keys, e.g. PLAT-101, ORCH-202. */
const JIRA_TICKET_RE = /\b[A-Z][A-Z0-9]+-\d+\b/;

/**
 * Thin client over the Bitbucket Cloud REST API. Knows how to list commits for
 * a single repo in the configured workspace and normalize them into the
 * frontend's `Commit` shape.
 */
@Injectable()
export class BitbucketService {
  private readonly logger = new Logger(BitbucketService.name);
  private readonly workspace: string;
  private readonly authHeader: string;

  constructor(private readonly config: ConfigService) {
    this.workspace = this.config.get<string>('BITBUCKET_WORKSPACE', '');
    const username = this.config.get<string>('BITBUCKET_USERNAME', '');
    const appPassword = this.config.get<string>('BITBUCKET_APP_PASSWORD', '');

    if (!this.workspace || !username || !appPassword) {
      this.logger.warn(
        'Bitbucket credentials are not fully configured. Set BITBUCKET_WORKSPACE, ' +
          'BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD (see .env.example).',
      );
    }

    this.authHeader =
      'Basic ' +
      Buffer.from(`${username}:${appPassword}`).toString('base64');
  }

  /**
   * Fetch up to `limit` commits for `repoSlug` on `branch`, tagged with the
   * owning `serviceId`, newest first.
   */
  async getCommits(
    serviceId: string,
    repoSlug: string,
    branch: string,
    limit: number,
  ): Promise<Commit[]> {
    const raw = await this.fetchRawCommits(repoSlug, branch, limit);
    return raw.map((c) => this.toCommit(c, serviceId));
  }

  /** Walks Bitbucket's cursor pagination until `limit` commits are collected. */
  private async fetchRawCommits(
    repoSlug: string,
    branch: string,
    limit: number,
  ): Promise<BitbucketCommit[]> {
    const collected: BitbucketCommit[] = [];
    // The /commits/{revision} form scopes to a branch/tag/sha.
    const first = `${API_BASE}/repositories/${encodeURIComponent(
      this.workspace,
    )}/${encodeURIComponent(repoSlug)}/commits/${encodeURIComponent(branch)}?pagelen=50`;

    let url: string | undefined = first;
    while (url && collected.length < limit) {
      const page: BitbucketPaginated<BitbucketCommit> =
        await this.request<BitbucketPaginated<BitbucketCommit>>(url, repoSlug);
      collected.push(...page.values);
      url = page.next;
    }

    return collected.slice(0, limit);
  }

  private async request<T>(url: string, repoSlug: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: {
          Authorization: this.authHeader,
          Accept: 'application/json',
        },
      });
    } catch (err) {
      throw new ServiceUnavailableException(
        `Failed to reach Bitbucket for "${repoSlug}": ${(err as Error).message}`,
      );
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      this.logger.error(
        `Bitbucket ${res.status} for "${repoSlug}": ${body.slice(0, 300)}`,
      );
      throw new ServiceUnavailableException(
        `Bitbucket returned ${res.status} for repo "${repoSlug}"`,
      );
    }

    return (await res.json()) as T;
  }

  /** Normalize a Bitbucket commit into the frontend `Commit` shape. */
  private toCommit(raw: BitbucketCommit, serviceId: string): Commit {
    const message = (raw.message ?? '').trim();
    return {
      sha: raw.hash,
      serviceId,
      jiraTicketId: JIRA_TICKET_RE.exec(message)?.[0] ?? '',
      message,
      author: this.authorName(raw),
      timestamp: raw.date,
    };
  }

  private authorName(raw: BitbucketCommit): string {
    const user = raw.author?.user;
    if (user?.display_name) return user.display_name;
    if (user?.nickname) return user.nickname;
    // Fall back to the raw "Name <email>" string, stripping the email.
    const rawAuthor = raw.author?.raw ?? '';
    return rawAuthor.replace(/\s*<[^>]*>\s*$/, '').trim() || 'unknown';
  }
}

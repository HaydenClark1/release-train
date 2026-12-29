/** Shapes of the Bitbucket Cloud REST API v2 responses we consume. */

export interface BitbucketAuthor {
  /** Raw author string, e.g. "Jane Doe <jane@example.com>". */
  raw?: string;
  user?: {
    display_name?: string;
    nickname?: string;
  };
}

export interface BitbucketCommit {
  hash: string;
  message: string;
  date: string;
  author?: BitbucketAuthor;
}

export interface BitbucketPaginated<T> {
  values: T[];
  /** Absolute URL of the next page, if any. */
  next?: string;
  page?: number;
  pagelen?: number;
  size?: number;
}

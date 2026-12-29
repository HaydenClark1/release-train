# Release Train — Backend

A small [NestJS](https://nestjs.com) HTTP service that pulls git commits from
each release-train service's Bitbucket repo and returns them in the shape the
frontend dashboard expects.

```
React frontend ──fetch──▶ Nest (HTTP :3000/api) ──▶ Bitbucket Cloud REST API
```

## How it works

- Each service is a Bitbucket repo in one workspace. The service → repo-slug map
  lives in [`src/config/services.config.ts`](src/config/services.config.ts)
  (override at runtime with the `SERVICES_JSON` env var).
- `BitbucketService` calls `GET /2.0/repositories/{workspace}/{repo}/commits/{branch}`,
  walks pagination, and normalizes each commit into the frontend `Commit` type
  (`sha`, `serviceId`, `jiraTicketId`, `message`, `author`, `timestamp`).
- The Jira ticket id is parsed from the commit message (e.g. `PLAT-101`).

## Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in your Bitbucket workspace + app password
npm run start:dev
```

Create the app password under **Bitbucket → Account settings → App passwords**
with the **Repositories: Read** scope.

## Endpoints

All under the `/api` prefix.

| Method | Path | Description |
| ------ | ---- | ----------- |
| `GET` | `/api/health` | Liveness check. |
| `GET` | `/api/services` | The configured services and their repo slugs. |
| `GET` | `/api/commits?branch=&limit=` | Commits for every service (parallel; per-repo failures isolated). |
| `GET` | `/api/services/:serviceId/commits?branch=&limit=` | Commits for one service. |

Query params:
- `branch` — branch/tag/sha to read (default `DEFAULT_BRANCH`, usually `main`).
- `limit` — max commits per service (default `COMMIT_LIMIT`).

Example:

```bash
curl "http://localhost:3000/api/services/svc-evs/commits?branch=main&limit=10"
```

```json
[
  {
    "sha": "9f3c1ab...",
    "serviceId": "svc-evs",
    "jiraTicketId": "EVS-401",
    "message": "feat(evs): EVS-401 charging session telemetry ingestion",
    "author": "Heidi",
    "timestamp": "2026-12-16T14:00:00+00:00"
  }
]
```

## Environment

See [`.env.example`](.env.example). Key vars: `BITBUCKET_WORKSPACE`,
`BITBUCKET_USERNAME`, `BITBUCKET_APP_PASSWORD`, `PORT`, `CORS_ORIGIN`,
`DEFAULT_BRANCH`, `COMMIT_LIMIT`.

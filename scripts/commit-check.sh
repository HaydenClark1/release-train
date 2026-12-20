#!/usr/bin/env bash
set -euo pipefail

# ---------------------------------------------------------------------------
# Conventional commit + Jira ticket enforcer
#
# Required format:  type(scope): TICKET-123 short description
# Example:          feat(auth): XXX-1000 add OAuth2 login
#
# Scope is optional. Breaking changes (!) are allowed, e.g.:
#   feat(api)!: XXX-1000 drop support for v1 endpoints
#
# Merge commits are skipped automatically.
# ---------------------------------------------------------------------------

TYPES="feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert"
PATTERN="^(${TYPES})(\([^)]+\))?!?: [A-Z]+-[0-9]+ .+"

RANGE="${BITBUCKET_PR_DESTINATION_COMMIT}..HEAD"

echo "Checking commits in range: ${RANGE}"
echo ""

commits=$(git log --no-merges --pretty=format:"%H %s" "${RANGE}")

if [ -z "${commits}" ]; then
    echo "No commits found — nothing to check."
    exit 0
fi

failed=0
total=0

while IFS= read -r line; do
    [ -z "${line}" ] && continue
    total=$((total + 1))
    sha="${line%% *}"
    message="${line#* }"

    if echo "${message}" | grep -qE "${PATTERN}"; then
        echo "  PASS  ${sha:0:7}  ${message}"
    else
        echo "  FAIL  ${sha:0:7}  ${message}"
        failed=$((failed + 1))
    fi
done <<< "${commits}"

echo ""
echo "Result: ${failed} of ${total} commit(s) failed."

if [ "${failed}" -gt 0 ]; then
    echo ""
    echo "Each commit must follow this format:"
    echo "  type(scope): TICKET-123 short description"
    echo ""
    echo "Valid types: ${TYPES}"
    echo "Jira ticket: uppercase letters, hyphen, digits  (e.g. ABC-42)"
    echo ""
    echo "Examples:"
    echo "  feat(checkout): XXX-1000 add promo code support"
    echo "  fix(api): XXX-1001 handle null response from payment gateway"
    echo "  chore: XXX-1002 bump node to 20"
    exit 1
fi

echo "All commits passed."
#!/usr/bin/env bash
# One-time setup: publishes @lofcz/formulajs for the first time and lets
# .github/workflows/release.yml publish every later version through npm trusted publishing (OIDC).
#
# Run in your terminal:  bash scripts/bootstrap-publish-and-trust.sh
# npm login, publish and trust may print a link to open in a browser for your 2FA confirmation.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

PACKAGE="@lofcz/formulajs"
REPO="lofcz/formulajs"
WORKFLOW="release.yml"
REGISTRY="https://registry.npmjs.org"

DRY_RUN=false
case "${1:-}" in
  "") ;;
  --dry-run) DRY_RUN=true ;;
  *)
    echo "Usage: bash scripts/bootstrap-publish-and-trust.sh [--dry-run]"
    echo "Publishes $PACKAGE if this version is missing on npm, then trusts $REPO $WORKFLOW."
    echo "Requires Bun, npm >= 11.15 and an interactive terminal. Finished steps are skipped on a rerun."
    exit 0
    ;;
esac

node -e '
  const [major, minor] = process.argv[1].split(".").map(Number);
  if (!(major > 11 || (major === 11 && minor >= 15))) {
    console.error("npm >= 11.15 required for npm trust. Update npm, then rerun.");
    process.exit(1);
  }
' "$(npm --version)"

if ! git diff --quiet HEAD -- package.json bun.lock; then
  echo "package.json or bun.lock has uncommitted changes; commit them first." >&2
  exit 1
fi

NAME="$(node -p "require('./package.json').name")"
VERSION="$(node -p "require('./package.json').version")"
if [[ "$NAME" != "$PACKAGE" ]]; then
  echo "Unexpected package: $NAME" >&2
  exit 1
fi

if ! command -v bun > /dev/null; then
  echo "Bun is required: https://bun.sh" >&2
  exit 1
fi

# Publish the last commit, not whatever is being edited in the working tree.
BUILD_DIR="$(mktemp -d)"
trap 'rm -rf "$BUILD_DIR"' EXIT
git archive HEAD | tar -x -C "$BUILD_DIR"
cd "$BUILD_DIR"

echo "+ $(git -C "$OLDPWD" log -1 --format='%h %s')"
echo "+ bun install --frozen-lockfile, then lint, format check, type check, build and tests"
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run typecheck
bun run build
bun run typecheck:dts
bun run test

if "$DRY_RUN"; then
  npm publish --dry-run --access public --registry="$REGISTRY"
  echo "+ npm trust github $PACKAGE --repo $REPO --file $WORKFLOW --allow-publish --yes"
  echo "Dry run complete. Nothing was published or trusted."
  exit 0
fi

if [[ ! -t 0 || ! -t 1 ]]; then
  echo "Run this script in your terminal so you can complete the npm browser/2FA prompts." >&2
  exit 1
fi

# Use your interactive npm session rather than a token supplied by the shell.
unset NPM_TOKEN NODE_AUTH_TOKEN
if ! npm whoami --registry="$REGISTRY" > /dev/null 2>&1; then
  echo "+ npm login --auth-type=web --registry=$REGISTRY"
  npm login --auth-type=web --registry="$REGISTRY"
fi

if found="$(npm view "$PACKAGE@$VERSION" version --registry="$REGISTRY" 2>&1)" && [[ -n "$found" ]]; then
  echo "$PACKAGE@$VERSION is on npm already; skipping publication."
elif [[ -z "$found" || "$found" == *E404* ]]; then
  npm publish --access public --registry="$REGISTRY"
else
  echo "$found" >&2
  echo "Registry lookup failed; nothing was published." >&2
  exit 1
fi

if npm trust list "$PACKAGE" --json --registry="$REGISTRY" 2> /dev/null \
  | node -e '
      let text = "";
      process.stdin.on("data", (chunk) => (text += chunk)).on("end", () => {
        const [repo, file] = process.argv.slice(1);
        let configs = [];
        try {
          configs = text.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).flatMap((value) => JSON.parse(value));
        } catch {}
        process.exit(configs.some((c) => c.type === "github" && c.repository === repo && c.file === file) ? 0 : 1);
      });
    ' "$REPO" "$WORKFLOW"; then
  echo "Already trusted; skipping."
else
  echo "+ npm trust github $PACKAGE --repo $REPO --file $WORKFLOW --allow-publish --yes"
  npm trust github "$PACKAGE" --repo "$REPO" --file "$WORKFLOW" --allow-publish --yes --registry="$REGISTRY"
fi

echo
echo "Done. Release with:  gh workflow run $WORKFLOW -R $REPO -f release_type=patch"

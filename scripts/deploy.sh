#!/usr/bin/env bash
# Build Civilatum and publish it as static files on a server you reach over ssh, optionally installing a Caddy
# route for it.
#   scripts/deploy.sh                build, upload, install the Caddy route if it changed, check the live page
#   SKIP_BUILD=1 scripts/deploy.sh   upload dist/ as it is
# Settings come from deploy/deploy.env (not in git; copy deploy/deploy.env.example) or the environment.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ -f deploy/deploy.env ]] && source deploy/deploy.env

: "${DEPLOY_HOST:?set DEPLOY_HOST (an ssh target) in deploy/deploy.env}"
: "${DEPLOY_DIR:?set DEPLOY_DIR (the server folder that holds the game) in deploy/deploy.env}"
: "${DEPLOY_URL:?set DEPLOY_URL (the public URL, ending in /) in deploy/deploy.env}"
CADDY_SITE_FILE="${CADDY_SITE_FILE:-}" # optional: a local Caddy file that routes DEPLOY_URL to DEPLOY_DIR/site
CADDY_ROUTE="${CADDY_ROUTE:-}"         # where it goes on the server, in a folder the main Caddyfile imports
REMOTE_DIR="$DEPLOY_DIR/site"

if [[ -z "${SKIP_BUILD:-}" ]]; then
  pnpm typecheck
  pnpm build
fi
[[ -f dist/index.html ]] || { echo "dist/index.html is missing: run pnpm build" >&2; exit 1; }

ssh -o ConnectTimeout=15 "$DEPLOY_HOST" "sudo mkdir -p $REMOTE_DIR && sudo chown -R \$(id -un): $DEPLOY_DIR"

# New hashed assets first, then the page that names them, then drop the old build's files.
rsync -az --chmod=a+rX --exclude=index.html dist/ "$DEPLOY_HOST:$REMOTE_DIR/"
rsync -az --chmod=a+rX --delete dist/ "$DEPLOY_HOST:$REMOTE_DIR/"

# Install the route only when it differs, and only after Caddy accepts every site file with it in place.
if [[ -n "$CADDY_SITE_FILE" && -n "$CADDY_ROUTE" ]] && ! ssh "$DEPLOY_HOST" "sudo cat $CADDY_ROUTE 2>/dev/null" | cmp -s - "$CADDY_SITE_FILE"; then
  echo "Installing the Caddy route..."
  sites=$(dirname "$CADDY_ROUTE")
  scp -q "$CADDY_SITE_FILE" "$DEPLOY_HOST:/tmp/civilatum.route"
  ssh "$DEPLOY_HOST" "set -e
    T=\$(mktemp -d)
    mkdir \$T/sites
    sudo cp $sites/* \$T/sites/
    sudo cp /tmp/civilatum.route \$T/sites/$(basename "$CADDY_ROUTE")
    echo \"import \$T/sites/*\" > \$T/Caddyfile
    sudo caddy validate --config \$T/Caddyfile --adapter caddyfile >/dev/null 2>\$T/err || { cat \$T/err >&2; exit 1; }
    sudo cp /tmp/civilatum.route $CADDY_ROUTE
    sudo systemctl reload caddy || { sudo rm -f $CADDY_ROUTE; sudo systemctl reload caddy; echo 'Caddy refused the reload: route removed' >&2; exit 1; }
    sudo rm -rf \$T /tmp/civilatum.route"
fi

# The live page must name the script this build produced, and that script must be served.
want=$(grep -o 'assets/index-[^"]*\.js' dist/index.html)
got=$(curl -fsS "$DEPLOY_URL" | grep -o 'assets/index-[^"]*\.js' || true)
[[ "$want" == "$got" ]] || { echo "Live page names '$got', this build is '$want'" >&2; exit 1; }
code=$(curl -s -o /dev/null -w '%{http_code}' "$DEPLOY_URL$want")
[[ "$code" == 200 ]] || { echo "$DEPLOY_URL$want answered $code" >&2; exit 1; }
echo "Live: $DEPLOY_URL ($want)"

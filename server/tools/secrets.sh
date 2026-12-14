#!/bin/bash
# Sends the Worker's secrets from Doppler to Cloudflare. Run it after changing one there. Prints names only.
set -euo pipefail
cd "$(dirname "$0")/.."
doppler run --project suite-shared --config dev_pond_oven -- python3 -c '
import json, os
print(json.dumps({k: os.environ["POND_" + k] for k in ("AUTH_SECRET", "TURNSTILE_SECRET", "ADMIN_EMAILS")}))' | npx wrangler secret bulk

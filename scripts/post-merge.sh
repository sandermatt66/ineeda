#!/bin/bash
set -e
# api-spec (code generator only) is skipped: the package firewall refuses its cross-spawn dependency.
pnpm install --frozen-lockfile --filter "!@workspace/api-spec"
pnpm --filter @workspace/db run push

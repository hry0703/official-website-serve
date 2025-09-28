#!/usr/bin/env bash
set -euo pipefail
ENV_NAME=${1:-development}
SRC_FILE=".env.${ENV_NAME}.example"
DST_FILE=".env.${ENV_NAME}"
if [ ! -f "$SRC_FILE" ]; then
  echo "Source $SRC_FILE not found" >&2
  exit 1
fi
cp "$SRC_FILE" "$DST_FILE"
echo "Copied $SRC_FILE -> $DST_FILE"



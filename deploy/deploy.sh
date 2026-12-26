#!/bin/sh
# The only thing GitHub's SSH key may run (see DEPLOY.md). It asks for a commit id to deploy and
# sends a short-lived registry token on standard input.
set -eu
cd "$(dirname "$0")"

tag=${SSH_ORIGINAL_COMMAND:-${1:-}}
case $tag in
'' | *[!0-9a-f]*)
	echo 'Expected a commit id' >&2
	exit 1
	;;
esac

# Keeps the token out of the user's home folder.
DOCKER_CONFIG=$(mktemp -d)
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
docker login ghcr.io --username gturetchi --password-stdin

export TAG="$tag"
docker compose pull --quiet
docker compose up --detach --wait --wait-timeout 120
echo "TAG=$tag" >release.env

# Remove this site's older images only; other projects on the server are left alone.
docker image ls ghcr.io/gturetchi/moscraciun --format '{{.Repository}}:{{.Tag}}' |
	grep -v ":$tag\$" | xargs -r docker image rm >/dev/null 2>&1 || true
echo "Deployed $tag"

#!/bin/sh
set -eu
# Writable shell for sandbox innovators; no platform secrets in this image.
# Only workspace-ingress-service reaches these ports, on the workspace's internal network, and it authenticates
# the person. TTYD_CREDENTIAL is this workspace's own user:password, which the ingress adds to each request;
# set -u stops the container when it is missing. --check-origin refuses cross-origin WebSockets.
ttyd --port 7681 --writable --check-origin --credential "$TTYD_CREDENTIAL" bash &
exec code-server --bind-addr 0.0.0.0:8080 --auth none

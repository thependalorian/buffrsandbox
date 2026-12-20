#!/usr/bin/env bash
# Live check of the per-workspace network design on a real Docker engine (G-059). Uses alpine only.
# Builds two internal workspace networks (as compute-spec networkSpec does) and two dual-homed stand-ins,
# one for the egress proxy and one for the ingress, then asserts:
#   1. a raw outbound TCP connection from a workspace fails (internal network, no gateway)
#   2. the workspace cannot reach the Docker host either
#   3. the workspace reaches the egress proxy by its alias on its own network
#   4. workspace A cannot reach workspace B
#   5. the ingress reaches the workspace app by container name across the internal network
#   6. the proxy itself still reaches the internet through its own network
# Removes everything it created. Exit 0 only when all six hold.
set -uo pipefail
IMG=alpine:3.22
TAG="wsnet-check-$$"
NET_A="$TAG-a"; NET_B="$TAG-b"; NET_P="$TAG-edge"
fail=0
ok() { echo "ok: $1"; }
bad() { echo "FAIL: $1"; fail=1; }
cleanup() {
  docker rm -f "$TAG-wa" "$TAG-wb" "$TAG-proxy" "$TAG-ingress" >/dev/null 2>&1
  docker network rm "$NET_A" "$NET_B" "$NET_P" >/dev/null 2>&1
}
trap cleanup EXIT

docker pull -q "$IMG" >/dev/null || { echo "FAIL: cannot pull $IMG"; exit 1; }
docker network create --internal --subnet 10.213.250.0/28 "$NET_A" >/dev/null
docker network create --internal --subnet 10.213.250.16/28 "$NET_B" >/dev/null
docker network create "$NET_P" >/dev/null

serve() { echo "while true; do echo -e 'HTTP/1.1 200 OK\r\n\r\n$1' | nc -l -p $2; done"; }
docker run -d --name "$TAG-proxy" --network "$NET_P" "$IMG" sh -c "$(serve proxy 3051)" >/dev/null
docker run -d --name "$TAG-ingress" --network "$NET_P" "$IMG" sleep 600 >/dev/null
for net in "$NET_A" "$NET_B"; do
  docker network connect --alias egress-proxy-service "$net" "$TAG-proxy"
  docker network connect "$net" "$TAG-ingress"
done
docker run -d --name "$TAG-wa" --network "$NET_A" "$IMG" sh -c "$(serve workspace-a 8080)" >/dev/null
docker run -d --name "$TAG-wb" --network "$NET_B" "$IMG" sh -c "$(serve workspace-b 8080)" >/dev/null
sleep 2

if docker exec "$TAG-wa" sh -c 'nc -z -w 4 1.1.1.1 443' >/dev/null 2>&1; then bad "workspace opened a raw connection to 1.1.1.1:443"; else ok "raw outbound connection from the workspace fails"; fi

if docker exec "$TAG-wa" sh -c 'nc -z -w 3 host.docker.internal 22 || nc -z -w 3 172.17.0.1 22' >/dev/null 2>&1; then bad "workspace reached the Docker host"; else ok "workspace cannot reach the Docker host"; fi

if docker exec "$TAG-wa" sh -c 'nc -z -w 4 egress-proxy-service 3051' >/dev/null 2>&1; then ok "workspace reaches the egress proxy by alias"; else bad "workspace cannot reach egress-proxy-service:3051"; fi

ipb="$(docker inspect -f "{{(index .NetworkSettings.Networks \"$NET_B\").IPAddress}}" "$TAG-wb")"
if docker exec "$TAG-wa" sh -c "nc -z -w 3 $ipb 8080" >/dev/null 2>&1; then bad "workspace A reached workspace B at $ipb"; else ok "workspace A cannot reach workspace B"; fi

if docker exec "$TAG-ingress" sh -c "wget -q -T 4 -O - http://$TAG-wa:8080/ | grep -q workspace-a"; then ok "ingress reaches the workspace app by container name"; else bad "ingress cannot reach $TAG-wa:8080"; fi

if docker exec "$TAG-proxy" sh -c 'nc -z -w 5 1.1.1.1 443' >/dev/null 2>&1; then ok "proxy keeps its internet route"; else bad "proxy lost its internet route after joining internal networks"; fi

[ "$fail" = 0 ] && echo "ok: workspace network live check (6 of 6)" || echo "FAIL: workspace network live check"
exit "$fail"

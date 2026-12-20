# IDE + ttyd in one image (plan: Console/pty on a second port of the workspace container).
# Build: docker build -t buffrsandbox/workspace-ide:4.136.2-r3 -f apps/workspace-service/workspace-image/Dockerfile apps/workspace-service/workspace-image
FROM codercom/code-server:4.136.2

USER root
ARG TTYD_VERSION=1.7.7
RUN ARCH="$(uname -m)" && curl -fsSL "https://github.com/tsl0922/ttyd/releases/download/${TTYD_VERSION}/ttyd.${ARCH}" -o /usr/local/bin/ttyd \
  && chmod +x /usr/local/bin/ttyd

COPY entrypoint.sh /usr/local/bin/workspace-entrypoint.sh
RUN chmod +x /usr/local/bin/workspace-entrypoint.sh

USER coder
EXPOSE 8080 7681
ENTRYPOINT ["/usr/local/bin/workspace-entrypoint.sh"]

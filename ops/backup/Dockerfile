FROM alpine:3.24.1@sha256:28bd5fe8b56d1bd048e5babf5b10710ebe0bae67db86916198a6eec434943f8b AS script
COPY backup.sh /backup.sh
RUN sh -n /backup.sh && chmod 0555 /backup.sh

FROM postgres:18.7-alpine3.24@sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71
RUN apk add --no-cache ca-certificates curl
COPY --from=script /backup.sh /usr/local/bin/megatravel-backup
USER postgres
ENTRYPOINT ["/usr/local/bin/megatravel-backup"]

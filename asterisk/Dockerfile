FROM ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && \
    apt-get install -y --no-install-recommends asterisk gettext-base && \
    rm -rf /var/lib/apt/lists/*
COPY pjsip.conf.template /etc/asterisk/pjsip.conf.template
COPY extensions.conf rtp.conf modules.conf /etc/asterisk/
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 5060/udp 10000-10099/udp
ENTRYPOINT ["/entrypoint.sh"]

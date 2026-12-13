#!/bin/sh
envsubst '${HOST_IP} ${SIP_PASS_1001} ${SIP_PASS_2001}' \
  < /etc/asterisk/pjsip.conf.template > /etc/asterisk/pjsip.conf
exec asterisk -f
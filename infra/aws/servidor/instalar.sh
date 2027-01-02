#!/bin/bash
# Programa la copia de cada hora, las credenciales de AWS y la vigilancia. Se puede repetir.
set -euo pipefail
tarea() {
  cat > "/etc/systemd/system/plataforma-$1.service" <<FIN
[Unit]
Description=Plataforma: $1
After=docker.service
[Service]
Type=oneshot
ExecStart=/opt/plataforma/actual/$1.sh
FIN
  cat > "/etc/systemd/system/plataforma-$1.timer" <<FIN
[Timer]
OnCalendar=$2
Persistent=true
[Install]
WantedBy=timers.target
FIN
  systemctl daemon-reload
  systemctl enable --now "plataforma-$1.timer"
}
tarea copia '*:17'
tarea credenciales '*:0/15'
tarea vigilar '*:0/5'

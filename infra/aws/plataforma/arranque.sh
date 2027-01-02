#!/bin/bash
# Se ejecuta una sola vez, al crear la máquina. La aplicación llega después, al publicar.
# Lo que va haciendo queda en /var/log/cloud-init-output.log.
set -euxo pipefail
export DEBIAN_FRONTEND=noninteractive

# Memoria de reserva en disco, para los picos.
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo 'vm.swappiness=10' > /etc/sysctl.d/60-plataforma.conf && sysctl -p /etc/sysctl.d/60-plataforma.conf

# Mientras se instala se le cambia la IP, y eso corta las descargas.
insistir() {
  for _ in $(seq 10); do "$@" && return 0; sleep 15; done
  return 1
}
insistir apt-get update
insistir apt-get install -y docker.io docker-compose-v2 jq unattended-upgrades
insistir snap install aws-cli --classic

# Arreglos de seguridad del sistema cada día, y reinicio de madrugada solo si hace falta.
cat > /etc/apt/apt.conf.d/52plataforma <<'FIN'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "03:30";
FIN

install -d -m 700 /opt/plataforma
# Los dos valores los pone Terraform.
# shellcheck disable=SC2154
echo "s3://${cubo}" > /opt/plataforma/destino-copias
# shellcheck disable=SC2154
echo "${rol}" > /opt/plataforma/rol-archivos
touch /opt/plataforma/lista

#!/bin/sh
# Se ejecuta una sola vez, al crear la máquina. La aplicación llega después, al publicar. Lightsail lo lanza con «sh»,
# que no conoce «pipefail»: por eso se guarda y se ejecuta con bash.
cat > /root/arranque.sh <<'TODO'
set -euxo pipefail
export DEBIAN_FRONTEND=noninteractive

# Memoria de reserva en disco, para los picos.
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo 'vm.swappiness=10' > /etc/sysctl.d/60-plataforma.conf && sysctl -p /etc/sysctl.d/60-plataforma.conf

apt-get update
apt-get install -y docker.io docker-compose-v2 unattended-upgrades
snap install aws-cli --classic

# Arreglos de seguridad del sistema cada día, y reinicio de madrugada solo si hace falta.
cat > /etc/apt/apt.conf.d/52plataforma <<'FIN'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "03:30";
FIN

install -d -m 700 /opt/plataforma
echo "s3://${cubo}" > /opt/plataforma/destino-copias
touch /opt/plataforma/lista
TODO
bash /root/arranque.sh < /dev/null > /var/log/arranque-plataforma.log 2>&1

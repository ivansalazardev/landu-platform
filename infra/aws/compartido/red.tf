data "aws_availability_zones" "disponibles" {
  state = "available"

  filter {
    name   = "opt-in-status"
    values = ["opt-in-not-required"]
  }
}

locals {
  zonas = slice(data.aws_availability_zones.disponibles.names, 0, 2)
}

resource "aws_vpc" "red" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags                 = { Name = "plataformas" }
}

# Aquí van el balanceador y los contenedores. Tienen IP pública para salir a internet sin pagar una
# pasarela NAT, pero su cortafuegos solo deja entrar al balanceador.
resource "aws_subnet" "publica" {
  count = 2

  vpc_id            = aws_vpc.red.id
  cidr_block        = cidrsubnet(aws_vpc.red.cidr_block, 8, count.index)
  availability_zone = local.zonas[count.index]
  tags              = { Name = "publica-${count.index + 1}" }
}

# Aquí van las bases de datos: sin salida ni entrada desde internet.
resource "aws_subnet" "privada" {
  count = 2

  vpc_id            = aws_vpc.red.id
  cidr_block        = cidrsubnet(aws_vpc.red.cidr_block, 8, count.index + 10)
  availability_zone = local.zonas[count.index]
  tags              = { Name = "privada-${count.index + 1}" }
}

resource "aws_internet_gateway" "salida" {
  vpc_id = aws_vpc.red.id
}

resource "aws_route_table" "publica" {
  vpc_id = aws_vpc.red.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.salida.id
  }
}

resource "aws_route_table_association" "publica" {
  count = 2

  subnet_id      = aws_subnet.publica[count.index].id
  route_table_id = aws_route_table.publica.id
}

resource "aws_db_subnet_group" "privada" {
  name       = "plataformas"
  subnet_ids = aws_subnet.privada[*].id
}

terraform {
  required_version = "~> 1.17"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  # El cubo y la clave se dan al iniciar; ver README.md.
  backend "s3" {}
}

locals {
  etiquetas = { gestionado_por = "terraform" }
}

provider "aws" {
  region = "eu-south-2"

  default_tags {
    tags = local.etiquetas
  }
}

# Las comprobaciones de caídas solo existen en esta región. Por ella no pasa ningún dato de clientes.
provider "aws" {
  alias  = "global"
  region = "us-east-1"

  default_tags {
    tags = local.etiquetas
  }
}

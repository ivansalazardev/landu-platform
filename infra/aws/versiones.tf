terraform {
  required_version = ">= 1.11"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.9"
    }
  }

  # El cubo y la clave se dan al iniciar; ver README.md.
  backend "s3" {}
}

provider "aws" {
  region = var.region

  default_tags {
    tags = { gestionado_por = "terraform" }
  }
}

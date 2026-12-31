# Se copia a landu.tfvars, que no se sube al repositorio.
correo_alertas = "alertas@ejemplo.es"

landu = {
  dominio     = "ejemplo.es"
  dominio_api = "api.ejemplo.es"
  registros = [
    { nombre = "", tipo = "MX", valores = ["0 mx.correo.example"] },
    { nombre = "", tipo = "TXT", valores = ["v=spf1 include:correo.example ~all"] },
  ]
  # version = "etiqueta de las imágenes"
  # correo  = { de = "Landu <avisos@ejemplo.es>", para = "equipo@ejemplo.es" }
  # asistente = { region_voz = "eu-central-1" }
}

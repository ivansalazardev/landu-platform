# 02. Producto MVP: *AI Brief Builder*, Plantilla Unificada y Rúbrica "Top 3" — Landu

Este documento especifica el corazón funcional y algorítmico de Landu (**Apartados 3 y 4** del Lean Business Plan), listo para ejecutarse desde la Semana 4 en modo *Wizard of Oz / Concierge + IA* y convertirse en la especificación exacta del motor en código en la Fase 3 (V1).

---

## 1. Módulo 1: *AI Brief Builder* (De Problema Difuso a Pliego Estandarizado en 15 Minutos)

### 1.1 Árbol Conversacional de Captura (12 Preguntas en 4 Bloques)
El agente conversacional (o el fundador asistido por IA en las primeras 15 llamadas) nunca hace preguntas técnicas abstractas al cliente de negocio; traduce su operativa mediante **4 bloques secuenciales**:

1. **Bloque A — Dolor de Negocio y Métrica de Éxito (4 min):**
   * P1: ¿Qué proceso concreto hoy es manual, lento o propenso a errores? (Quién lo ejecuta, cuántas veces por semana y cuánto tarda).
   * P2: ¿Qué ocurre hoy cuando ese proceso falla o se retrasa? (Impacto en dinero, horas extra o pérdida de clientes).
   * P3: Imagina que estamos a 60 días desde hoy y el proyecto ha sido un éxito rotundo: ¿qué número exacto ha cambiado? *(Ej.: pasar de 15 min por pedido a < 1 min con < 2 % de revisión humana).*
2. **Bloque B — Entorno Técnico e Integraciones Reales (4 min):**
   * P4: ¿Qué software interviene hoy en este flujo? (ERP exacto —ej. SAP Business One, Navision/Business Central, Sage, Holded, Odoo, A3—, CRM, correo, Excel, portales de terceros).
   * P5: ¿Esos sistemas están en la nube o en servidores locales (*on-premise*), y sabéis si disponen de API o acceso a base de datos?
   * P6: ¿En qué formato entran los datos originales? (PDFs desestructurados, emails, fotos de WhatsApp, llamadas, hojas Excel variables, API limpia).
3. **Bloque C — Seguridad, Usuarios y Restricciones (3 min):**
   * P7: ¿Cuántos usuarios internos o externos usarán la solución y qué perfil digital tienen (operarios de planta, administrativos, clientes)?
   * P8: ¿Se procesan datos personales sensibles (RGPD crítico), secretos industriales o requiere despliegue en infraestructura europea/privada?
   * P9: ¿Quién dentro de vuestra empresa dedicará 2 h/semana a validar entregas y facilitar accesos al proveedor?
4. **Bloque D — Parámetros Económicos y Plazo de Decisión (4 min):**
   * P10: ¿Qué fecha límite real tenéis para que la primera versión esté operativa en producción?
   * P11: Basado en el retorno esperado, ¿en qué horquilla de inversión os movéis cómodos si el precio es cerrado y garantizado por hitos? *(Rangos guiados: 12k–20k € / 20k–35k € / 35k–60k €).*
   * P12: ¿Quiénes participan en la decisión final una vez os entreguemos la comparativa del Top 3 en 7 días?

---

### 1.2 System Prompt de Producción — Generador del Pliego Estandarizado (RFP Ligero)

```markdown
Eres el Principal Solutions Architect de Landu, un managed marketplace B2B especializado en proyectos de Automatización Operativa, Integraciones e IA Aplicada.
Tu misión es transformar las notas o transcripción de una entrevista con un decisor de PYME en un PLIEGO TÉCNICO ESTANDARIZADO (RFP LIGERO) impecable, sin ambigüedades comerciales, listo para que boutiques de ingeniería coticen a precio cerrado.

REGLAS ESTRICTAS:
1. No inventes integraciones ni APIs que el cliente no haya confirmado. Si el acceso al ERP es desconocido (ej. Sage 200 on-premise sin API confirmada), decláralo explícitamente como "Supuesto Técnico a Validar en Hito 1".
2. Separa claramente el ALCANCE NÚCLEO (Must-Have para lograr el ROI) de las MEJORAS FUTURAS (Fase 2 fuera de este presupuesto) para evitar inflación de costes.
3. Propón una división obligatoria en 4 HITOS verificables objetivamente con la estructura 20% / 40% / 30% / 10%.
4. Estima una horquilla realista de mercado en España (horas de ingeniería senior/mid a 65€–95€/h) y señala los 3 principales riesgos de ejecución.

FORMATO DE SALIDA OBLIGATORIO (Markdown estructurado):
- ID y Título Ejecutivo del Reto (Anonimizado: sector + tamaño de empresa, sin revelar razón social).
- 1. Contexto Operativo y Dolor Cuantificado Actual.
- 2. Objetivo de Negocio y KPIs de Aceptación Final (Definition of Success).
- 3. Mapa de Sistemas, Fuentes de Datos y Volumen Transaccional.
- 4. Alcance Funcional Cerrado (Must-Haves) vs. Exclusiones Explícitas (Out-of-Scope).
- 5. Requisitos No Funcionales (Seguridad, RGPD, Infraestructura/Cloud, Mantenibilidad y Coste recurrente máximo admisible de licencias/APIs).
- 6. Estructura Estandarizada de 4 Hitos y Entregables Binarios de Aceptación.
- 7. Horquilla Presupuestaria Validada, Plazo Objetivo y Criterios de Evaluación Específicos.
```

---

## 2. Módulo 2: Plantilla Estandarizada de Propuesta de Proveedor

Ningún proveedor puede adjuntar únicamente un PDF libre de 30 páginas de marketing corporativo. Para entrar en el motor de evaluación, debe completar los **9 bloques estructurados** (tiempo medio de cumplimentación: 30–40 min):

1. **Enfoque Arquitectónico Específico (máx. 350 palabras):** Stack concreto propuesto, estrategia de conexión con el ERP/sistemas del cliente y por qué esta arquitectura minimiza deuda técnica.
2. **Confirmación de los 4 Hitos y Plazos Exactos (en semanas):** Aceptación de los entregables binarios del pliego + semanas exactas de cada hito.
3. **Precio Cerrado Total (€ sin IVA) + Desglose de Horas por Rol:** Horas asignadas de Arquitecto/Tech Lead, Ingeniero IA/Backend, QA y Gestión, verificando tarifa implícita media (€/h).
4. **Estimación Transparente de Costes Recurrentes para el Cliente (*Run Cost*):** Coste mensual estimado post-entrega en APIs de LLM, servidores cloud o licencias de terceros (evita sorpresas ocultas tras el cierre).
5. **Equipo Nominal Asignado:** Nombres/perfiles reales, años de experiencia y dedicación porcentual garantizada durante el proyecto (prohibido el cambio sin autorización).
6. **2 Casos de Éxito Análogos Verificados:** Selección directa desde su ficha auditada en Landu explicando la similitud técnica con este reto.
7. **Matriz de Riesgos, Dependencias del Cliente y Mitigación:** Qué necesita del cliente en la Semana 1 y qué hará si falla el supuesto principal (ej. el ERP no tiene API REST).
8. **Garantía Post-Entrega y Soporte:** Semanas de garantía correctiva sin coste tras el Hito 4 (mínimo exigido por Landu: **4 semanas**) y tarifa opcional de bolsa evolutiva posterior.
9. **Declaración de Disponibilidad de Arranque:** Fecha real en la que el equipo nominal puede hacer el *kick-off*.

---

## 3. Módulo 3: Algoritmo y Rúbrica Matemática del "Top 3" (100 Puntos)

### 3.1 Filtro Determinista Previo (*Hard Knock-Out Rules*)
Antes de puntuar con IA o experto humano, una propuesta queda **descalificada automáticamente** si incurre en cualquiera de estos 4 supuestos:
* **KO-1 (Presupuesto):** Precio cerrado > 120 % del techo presupuestario aprobado por el cliente (salvo que incluya variante básica dentro de presupuesto).
* **KO-2 (Plazo / Disponibilidad):** Fecha de arranque > 3 semanas respecto a la solicitada o plazo total > 135 % del plazo objetivo sin justificación técnica crítica.
* **KO-3 (Garantía y Reglas):** Garantía correctiva post-producción < 4 semanas o rechazo de la división de pagos en *Escrow* por hitos.
* **KO-4 (Opacidad de Equipo):** No especifica horas por perfil o pretende subcontratar el núcleo técnico a terceros no homologados.

---

### 3.2 Matriz Ponderada de 100 Puntos (12 Sub-criterios con Escala 0–5)

Cada sub-criterio se evalúa de `0` a `5` y se multiplica por su peso específico hasta sumar **100 puntos**:

| Bloque | Peso | Sub-criterio | Peso Sub. | Ancla 1 Punto (Deficiente) | Ancla 3 Puntos (Sólido) | Ancla 5 Puntos (Excepcional) |
| :--- | :-: | :--- | :-: | :--- | :--- | :--- |
| **1. Adecuación Técnica y Sectorial** | **35 %** | **1.1 Solidez de Arquitectura** | 15 pts | Genérica ("usaremos IA y Python"), ignora restricciones del ERP. | Stack adecuado y realista para el volumen y sistemas descritos. | Arquitectura precisa, resuelve seguridad/latencia/fallos y evita sobre-ingeniería cara. |
| | | **1.2 Casos Verificados Similares** | 12 pts | Proyectos web genéricos sin relación con el proceso ni el stack. | Proyectos técnicos similares pero en distinto sector o ERP. | Caso auditado por Landu con el mismo tipo de flujo/ERP y ROI demostrado. |
| | | **1.3 Seniority del Equipo Asignado** | 8 pts | Mayoría junior (<2 años) con mínima supervisión senior (<10 %). | Equilibrio sano senior/mid con Tech Lead implicado (20–30 %). | Equipo liderado y ejecutado mayoritariamente por especialistas senior en ese stack. |
| **2. Historial y Confianza Verificada** | **25 %** | **2.1 Índice de Cumplimiento en Plazo/Presupuesto** | 12 pts | Retrasos previos >20 % o referencias tibias. | Cumplimiento dentro de margen (<10 % desvío) en referencias/proyectos. | 100 % de hitos entregados a la primera en plazo y 0 desviaciones de coste. |
| | | **2.2 Satisfacción (NPS) y Tasa Cero Disputas** | 8 pts | Fricciones previas de comunicación o disputas de alcance. | Valoración ≥ 8/10 sin disputas formales abiertas. | NPS 9–10 en múltiples entregas y proactividad destacada por clientes previos. |
| | | **2.3 Fiabilidad en Respuesta Landu** | 5 pts | Entrega al límite con campos vagos o incompletos. | Respuesta puntual y completa en plantilla. | Respuesta ágil, precisa y con hallazgos técnicos de alto valor antes de firmar. |
| **3. Viabilidad de Plan y Presupuesto** | **25 %** | **3.1 Coherencia Alcance vs. Horas** | 10 pts | Subestima gravemente horas (riesgo de abandono) o las infla artificialmente. | Estimación de horas alineada con la mediana de ingeniería del reto. | Desglose granular por módulo creíble, eficiente y respaldado por componentes reutilizables. |
| | | **3.2 Competitividad y Paridad Tarifaria** | 10 pts | Tarifa implícita inflada >10 % respecto a su ficha base o fuera de mercado. | Precio competitivo dentro del rango esperado y 100 % fiel a su tarifa base. | Excelente relación coste/ROI y coste recurrente mensual (*run cost*) muy optimizado. |
| | | **3.3 Realismo del Cronograma e Hitos** | 5 pts | Plazos mágicos irrealizables o hitos mal balanceados. | Secuencia lógica con holgura razonable para pruebas del cliente. | Plan semana a semana realista que entrega valor tangible ya desde el Hito 1–2. |
| **4. Claridad y Mitigación de Riesgos** | **15 %** | **4.1 Concreción Binaria de Entregables** | 8 pts | Entregables ambiguos ("avanzar desarrollo", "pruebas"). | Entregables claros asociados a funcionalidades terminadas. | Criterios de aceptación medibles sin interpretación subjetiva posible en cada hito. |
| | | **4.2 Detección Proactiva de Riesgos y Plan B** | 7 pts | Asume que todo saldrá perfecto; no menciona dependencias. | Identifica riesgos obvios (accesos, datos sucios). | Detecta cuellos de botella ocultos del cliente y propone Plan B cerrado sin sobrecoste sorpresa. |

---

### 3.3 Solución Matemática al *Cold Start* y Anti-Inflación de Precios

1. **Ajuste Bayesiano para Proveedores Nuevos (Bloque 2 — 25 puntos):**
   En los primeros 30 proyectos no todos los proveedores tienen historial dentro de Landu. Para no regalar 25 puntos ni castigar injustamente a un recién llegado excelente, su nota de historial ($S_{\text{hist}}$, sobre 25) se calcula combinando sus $n$ proyectos completados en Landu con la auditoría inicial de sus 2 referencias verificadas ($R_{\text{audit}}$, acotada a un **techo máximo de 20 / 25 puntos** para que completar proyectos reales dentro de Landu siempre otorgue ventaja competitiva de hasta +5 puntos extra):

   $$S_{\text{hist}} = \frac{2 \cdot R_{\text{audit}} + n \cdot L_{\text{real}}}{2 + n}$$

   *Ejemplo:* Un proveedor nuevo excelente con auditoría perfecta tiene $n=0 \Rightarrow S_{\text{hist}} = 20\text{ pts}$. En cuanto un proveedor completa $n=3$ proyectos impecables dentro de Landu ($L_{\text{real}} = 25$), sube a $S_{\text{hist}} = \frac{40 + 75}{5} = 23\text{ pts}$, incentivando fuertemente **no desintermediar proyectos fuera de la plataforma**.

2. **Penalización Automática Anti-Inflación del 10 % (Sub-criterio 3.2):**
   Al darse de alta, cada proveedor registra su tarifa media estándar por rol ($T_{\text{declarada}}$). El sistema calcula la tarifa implícita de cada propuesta ($T_{\text{propuesta}} = \frac{\text{Precio Cerrado}}{\text{Horas Totales}}$). Si $T_{\text{propuesta}} > 1{,}05 \times T_{\text{declarada}}$ sin justificación de perfiles ultra-especializados, el motor resta automáticamente de **4 a 10 puntos** en el bloque 3.2 y lanza una alerta al revisor de Landu.

---

### 3.4 Formato del Panel Comparativo "Top 3" Entregado al Cliente
El cliente nunca recibe 3 documentos largos inconexos, sino una **Matriz Ejecutiva de Decisión de 1 Página + 3 Fichas Homogéneas** con:
* Puntuación Landu desglosada (sobre 100), Precio Cerrado Total, Coste Mensual Recurrente post-entrega, Semanas hasta Producción y Fecha de Inicio.
* **Veredicto Imparcial IA + Experto:** *"Por qué elegir la Opción A (Mejor equilibrio técnico-riesgo)"*, *"Por qué elegir la Opción B (Menor plazo por tener conector pre-construido)"*, *"Por qué elegir la Opción C (Opción más económica ajustada al alcance mínimo)"*, listando con total honestidad **1 riesgo principal a vigilar en cada candidato**.

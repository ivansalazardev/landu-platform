# 03. Arquitectura Legal, *Escrow* B2B y Operaciones (*Trust & Delivery Layer*) — Landu

Este documento resuelve operativamente los riesgos jurídicos, financieros y de horas de supervisión de Landu (**Apartados 3, 4 y 8** del Lean Business Plan).

---

## 1. Arquitectura Jurídica Blindada (Fase 1 a Mes 12)

Para evitar que Landu responda con su patrimonio ante un fallo técnico de un proveedor de 30.000 €, la arquitectura legal separa estrictamente **Ejecución Tecnológica** de **Intermediación, Custodia y Mediación**:

```mermaid
flowchart LR
    C["Empresa Cliente"] <-->|"1. SOW Bilateral de Ejecución (Hitos + Garantía + IP)"| P["Proveedor Verificado"]
    C -->|"2. Depósito SEPA por Hito"| E["Cuenta Escrow Segregada (Entidad Regulada)"]
    L["Landu (Intermediario y Mediador)"] -.->|"3. Orden de Liberación tras Acta de Hito"| E
    E -->|"4a. 90% Pago Neto al Proveedor"| P
    E -->|"4b. 10% Comisión Éxito (Factura Landu -> Proveedor)"| L
```

### 1.1 Los 3 Contratos Mínimos Viables (*Legal Term Sheet* para Abogado Mercantil)

#### A. Acuerdo Marco de Adhesión de Proveedores (*Founding Partner Agreement*)
* **Naturaleza jurídica:** Contrato mercantil de intermediación, curación y mandato de gestión de cobros a través de proveedor de servicios de pago regulado.
* **Comisión de Éxito (*Take Rate*):** **10 % + IVA** sobre cada hito efectivamente aprobado y cobrado (escalado al **8 %** para el tramo de proyecto que supere los 100.000 € con un mismo cliente). Facturado automáticamente por Landu al proveedor en el instante de la dispersión del hito.
* **Cláusula de Paridad Tarifaria:** El proveedor garantiza que las tarifas aplicadas en Landu no superan sus tarifas directas de mercado para proyectos equivalentes; el incumplimiento reiterado conlleva baja inmediata de la red.
* **Cláusula de No Elusión (*Non-Circumvention*) Proporcionada y Ejecutable:** Durante **18 meses** desde la presentación de una Empresa Cliente a través de Landu (tanto para el primer proyecto como para ampliaciones o nuevos encargos con esa misma empresa o filiales), toda contratación deberá canalizarse por Landu o devengará una **comisión compensatoria líquida y exigible del 15 %** del valor contratado (o un mínimo tasado de 3.500 € si ocultasen el importe), autorizando auditoría cruzada ante indicios fundados.
* **Seguro Obligatorio e Indemnidad:** Obligación de mantener póliza de RC Profesional TIC ≥ 300.000 € por siniestro y mantener indemne a Landu frente a reclamaciones del cliente derivadas de defectos técnicos, brechas de seguridad o vulneración de propiedad intelectual.

#### B. Contrato Marco y Anexo de Proyecto por Hitos (*Standard MSA + SOW*)
Elimina de raíz las 3 semanas de discusión entre abogados de ambas partes porque es **simétrico y justo**:
* **Estructura Estándar de 4 Hitos y Pagos en *Escrow*:**
  * **Hito 1 — Descubrimiento Técnico, Accesos y Prototipo/Arquitectura Validada (20 %):** Entregable en Semana 1–2. *(Válvula de seguridad: si en el Hito 1 se descubre una imposibilidad técnica oculta en los sistemas del cliente, cualquiera de las partes puede resolver el contrato liquidando solo el trabajo efectivo del Hito 1 sin penalización sobre el 80 % restante).*
  * **Hito 2 — Desarrollo del Núcleo Funcional en Entorno Staging (40 %):** Demo funcional con datos de prueba reales.
  * **Hito 3 — Integración End-to-End, Pruebas de Usuario (UAT) y Documentación (30 %):** Validación contra los KPIs binarios del pliego.
  * **Hito 4 — Puesta en Producción, Formación y Cierre de Garantía Inicial (10 %):** Liberado tras 15 días de operación estable en producción, manteniéndose vigentes las semanas restantes de garantía correctiva.
* **Cláusula de "Silencio Positivo" en Validación (Protección Crítica al Proveedor):** Una vez entregado un hito con sus evidencias en plataforma, el cliente dispone de **5 días hábiles** para aprobarlo o reportar por escrito un incumplimiento objetivo respecto al SOW. Si transcurren 5 días hábiles sin respuesta (y tras un recordatorio automático a las 72 h), el hito se considera **tácitamente aceptado** y se libera el pago al proveedor.
* **Propiedad Intelectual (*IP Transfer*):** El cliente adquiere el 100 % de los derechos de explotación exclusivos sobre los desarrollos específicos a medida conforme se liquida cada hito, conservando el proveedor la titularidad de sus librerías preexistentes (sobre las que otorga licencia perpetua, gratuita y no exclusiva al cliente).

#### C. Protocolo de Mediación Técnica Exprés (72 Horas)
* Si el cliente rechaza un entregable alegando que "no es lo esperado" y el proveedor sostiene que cumple el pliego, las partes se someten antes de cualquier vía judicial a la **Mediación Técnica Vinculante de Primera Instancia de Landu**:
  1. Un arquitecto independiente designado por Landu contrasta en **≤ 72 horas** el entregable desplegado contra los criterios binarios firmados en el SOW.
  2. Emitirá un dictamen técnico motivado proponiendo: (a) liberación íntegra si cumple el SOW, (b) lista cerrada de subsanaciones (*punch-list*) en plazo de 5–10 días antes de liberar, o (c) liberación parcial proporcional y resolución ordenada con reasignación prioritaria a otro proveedor del Top 3.

---

## 2. Selección e Implementación de Pasarela *Escrow* B2B en Europa

En transacciones B2B de 5.000 € a 25.000 € por hito en España/UE, **nunca se usan tarjetas de crédito** (comisiones del 1,5 %–2,9 % destruirían entre 375 € y 725 € de margen por proyecto). El flujo obligatorio es **Transferencia Bancaria SEPA a IBAN virtual segregado (*vIBAN Escrow*)**.

| Criterio | **Mangopay** (Recomendado Escala Marketplace) | **Lemonway** (Especialista B2B / Crowdfunding UE) | **Stripe Connect** (Rápido para MVP, matices en retención larga) |
| :--- | :--- | :--- | :--- |
| **Licencia Regulatoria UE** | Entidad de Dinero Electrónico (EMI Luxemburgo) — Cuentas *Escrow* puras sin límite temporal corto. | Entidad de Pago regulada ACPR (Francia/España) — Muy sólida en custodia B2B compleja. | EMI Irlanda — Excelente API, pero limita retención de fondos sin dispersar (>90 días requiere estructura especial). |
| **Soporte Pay-in SEPA vIBAN** | Sí, genera IBAN virtual único por wallet/cliente para conciliación automática. | Sí, IBANs virtuales conciliados pensados para tickets altos B2B. | Sí (Transferencias bancarias SEPA a balance conectado), conciliación muy limpia. |
| **Tiempo de *Onboarding* KYB Sociedad** | 2 a 5 días hábiles (escrituras + titular real UBO). | 3 a 7 días hábiles (riguroso en compliance B2B). | **24 a 48 horas** (la experiencia KYB más rápida del mercado). |
| **Coste Estimado por Proyecto (25k € en SEPA)** | ~90 € – 150 € (según volumen negociado; pay-in SEPA % muy bajo o fijo + split gratis). | ~120 € – 180 € + cuota mínima mensual en planes estándar. | Transferencia SEPA (~0,5 % con *cap* bajo de pocos euros por transferencia + 0,25 %/cuenta activa Connect). |
| **Idoneidad Lean por Fase** | **Ideal para Fase 3 (V1 definitiva)** cuando haya hitos de >60 días y alto volumen. | Alternativa sólida en Año 2 para proyectos industriales grandes (>50k €). | **Ideal para MVP Fase 2 (Meses 2–4)** por alta en 48 h sin cuotas fijas altas, dado que nuestros hitos duran solo 2–3 semanas (<90 días). |

> [!WARNING]
> **Regla Operativa Anti-Cuello de Botella KYB:** La verificación bancaria antiblanqueo (KYB: escrituras, DNI de administradores y acta de titularidad real) de un proveedor B2B puede tardar 4 días. Por eso, **el alta KYB en la pasarela de pagos se completa obligatoriamente al entrar como *Founding Partner***, nunca esperando al día en que gana su primer contrato.

---

## 3. SOP de Supervisión en $\le$ 8 Horas por Proyecto (*Project Success Playbook*)

Para cumplir el *Unit Economic* objetivo (245 €–280 € de coste interno humano por proyecto en Fase 3), la intervención humana de Landu sigue una **prescripción estricta de tiempo**:

| Fase del Ciclo | Tiempo Concierge (Mes 1–3) | Tiempo Meta V1 (Mes 5+) | Qué Automatiza la IA / Plataforma en V1 |
| :--- | :-: | :-: | :--- |
| **1. Captura y Validación del Pliego** | 2,5 h | **0,75 h (45m)** | El cliente conversa con el *AI Brief Builder*; el humano solo revisa alertas en 15 min y confirma presupuesto en llamada de 20 min. |
| **2. Invitación y Dudas de Proveedores** | 3,0 h | **0,50 h (30m)** | Matching automático por tags/capacidad + tablón único de Q&A anónimo resumido por IA para todos los invitados a la vez. |
| **3. Auditoría y Entrega del Top 3** | 4,5 h | **1,50 h (90m)** | El LLM puntúa la rúbrica, verifica paridad tarifaria y redacta el borrador comparativo; el experto valida y presenta en 45 min al cliente. |
| **4. Cierre MSA/SOW + *Kick-off*** | 3,0 h | **1,25 h (75m)** | Generación automática del SOW desde la propuesta ganadora + firma electrónica + asistencia de 45 min al *Kick-off* para fijar reglas de hitos. |
| **5. Seguimiento de 4 Hitos (Sin Disputa)** | 5,0 h | **2,50 h (150m)** | *Check-ins* asíncronos semanales por formulario de 2 min (semáforo Verde/Ámbar/Rojo); el humano solo entra si salta alerta Ámbar/Roja + revisión rápida de evidencias al liberar cada hito. |
| **6. Reserva Estadística de Mediación** | 2,0 h | **1,00 h (60m)** | Solo el ~15 % de los proyectos requieren intervención de mediación (6–7 h en ese caso concreto = ~1 h de media ponderada por cartera). |
| **TOTAL HORAS LANDU / PROYECTO** | **20,0 horas** | **7,5 horas** | **Ahorro del 62,5 % del tiempo operativo manteniendo control total.** |

/* Landu MVP 1 — Interactive Logic (Dual Landing, AI Brief Builder, Top 3 & Escrow) */

const BRIEF_PRESETS = {
  distribucion: {
    companySector: 'Distribución Mayorista Industrial (78 empleados)',
    processPain: 'Recepción manual de 140 pedidos diarios en PDF/email con formatos distintos de clientes y grabación línea por línea en SAP Business One.',
    painCost: '3 administrativos dedicando 28 h/semana (coste ~6.200 €/mes) + 4,5 % de errores en referencias y precios que generan abonos.',
    successMetric: 'Lectura y volcado automatizado del 90 % de pedidos en < 90 segundos con validación humana solo por excepción (< 1,5 % error).',
    erpSystem: 'SAP Business One',
    infraMode: 'onprem_unknown',
    dataFormat: 'PDFs desestructurados + adjuntos de correo',
    usersCount: '6 administrativos de ventas y 1 responsable de operaciones',
    securityReq: 'Datos mercantiles UE (RGPD estándar, alojamiento en servidores europeos)',
    ownerTime: 'Sí, responsable de operaciones con 3 h/semana asignadas',
    targetWeeks: '8',
    budgetBand: '20000-35000',
    deciderReady: 'yes_ceo_coo',
    commitmentMode: 'deposit_300'
  },
  industria: {
    companySector: 'Fabricación Auxiliar de Automoción (115 empleados)',
    processPain: 'Generación manual de certificados de calidad, partes de incidencias de planta y conciliación de albaranes de proveedores en hojas Excel desconectadas.',
    painCost: 'Retrasos de 4 días en cierre de lotes, ~4.800 €/mes en horas administrativas y penalizaciones de clientes Tier-1 por trazabilidad lenta.',
    successMetric: 'Trazabilidad documental automatizada con extracción IA y alertas en tiempo real integradas con Microsoft Business Central en < 5 minutos por lote.',
    erpSystem: 'Microsoft Dynamics 365 Business Central',
    infraMode: 'cloud_api',
    dataFormat: 'PDFs técnicos + hojas Excel variables + fotos desde tablet',
    usersCount: '12 técnicos de calidad/planta y 2 jefes de producción',
    securityReq: 'Secretos industriales + entorno cloud privado UE (Azure Europa)',
    ownerTime: 'Sí, director de calidad con 2 h/semana asignadas',
    targetWeeks: '9',
    budgetBand: '20000-35000',
    deciderReady: 'yes_ceo_coo',
    commitmentMode: 'agenda_lock'
  },
  servicios: {
    companySector: 'Ingeniería e Instalaciones Técnicas B2B (46 empleados)',
    processPain: 'Elaboración lenta de presupuestos técnicos y licitaciones comparando tarifas de 18 fabricantes en PDF y Excel de años anteriores.',
    painCost: 'Cada presupuesto complejo consume 14 horas de ingeniero senior; rechazamos 1 de cada 4 oportunidades por no llegar a plazo.',
    successMetric: 'Copiloto IA interno sobre histórico de obras y tarifas que genera borrador técnico-económico preciso en < 45 minutos.',
    erpSystem: 'Odoo Enterprise + SharePoint',
    infraMode: 'cloud_api',
    dataFormat: 'PDFs de pliegos + catálogos Excel + histórico Word/PDF',
    usersCount: '8 ingenieros de estudios y dirección técnica',
    securityReq: 'Confidencialidad comercial estricta sin entrenamiento de modelos públicos',
    ownerTime: 'Sí, director técnico con 2 h/semana asignadas',
    targetWeeks: '7',
    budgetBand: '15000-25000',
    deciderReady: 'yes_ceo_coo',
    commitmentMode: 'deposit_300'
  }
};

const TOP3_CANDIDATES = [
  {
    id: 'cand-a',
    code: 'Candidato A — Kinetix Ops Lab',
    city: 'Madrid · 14 ingenieros (72 % Senior)',
    badge: 'Mejor Equilibrio Técnico-Riesgo',
    recommended: true,
    totalScore: 91.5,
    priceFactor: 1.0,
    runCost: 190,
    weeksOffset: 0,
    startIn: '7 días naturales',
    warrantyWeeks: 8,
    blendedRate: 74,
    declaredRate: 73,
    scores: { tech: 33.0, hist: 22.5, viab: 22.5, clar: 13.5 },
    architecture: 'Pipeline Python + Azure Document Intelligence UE + cola de validación por excepción con conector nativo probado sobre ERP y logs auditables.',
    verdict: 'Única boutique con 2 casos verificados en el mismo flujo documental e ERP. Desglose granular de horas y plan de contingencia claro si la API requiere capa intermedia.',
    risk: 'Su Tech Lead principal tiene 20 % de dedicación compartida la semana 1; queda blindado por contrato al 40 % desde la semana 2.'
  },
  {
    id: 'cand-b',
    code: 'Candidato B — Nexo Industrial AI',
    city: 'Bilbao · 19 ingenieros (65 % Senior)',
    badge: 'Entrega Más Rápida',
    recommended: false,
    totalScore: 86.0,
    priceFactor: 1.12,
    runCost: 240,
    weeksOffset: -1,
    startIn: '5 días naturales',
    warrantyWeeks: 6,
    blendedRate: 79,
    declaredRate: 78,
    scores: { tech: 31.0, hist: 21.0, viab: 21.0, clar: 13.0 },
    architecture: 'Plataforma modular acelerada sobre conectores industriales propios + orquestación de agentes LLM con trazabilidad ISO y panel de auditoría.',
    verdict: 'Recorta una semana el tiempo a producción gracias a conectores reutilizables ya desplegados en clientes manufactureros.',
    risk: 'Precio un 12 % superior a la mediana y coste recurrente mensual más alto por licenciamiento de su conector base.'
  },
  {
    id: 'cand-c',
    code: 'Candidato C — Vértice Datos B2B',
    city: 'Valencia · 9 ingenieros (58 % Senior)',
    badge: 'Opción Más Económica',
    recommended: false,
    totalScore: 81.5,
    priceFactor: 0.86,
    runCost: 135,
    weeksOffset: 1,
    startIn: '10 días naturales',
    warrantyWeeks: 4,
    blendedRate: 64,
    declaredRate: 64,
    scores: { tech: 27.5, hist: 19.5, viab: 22.5, clar: 12.0 },
    architecture: 'Automatización ligera sobre n8n self-hosted + microservicio FastAPI + modelos eficientes en nube europea minimizando gasto mensual.',
    verdict: 'Excelente relación ROI y menor coste operativo mensual post-entrega. Muy adecuada si el alcance se mantiene estrictamente en los Must-Haves.',
    risk: 'Garantía en el mínimo exigido (4 semanas) y menor margen de holgura ante integraciones on-premise complejas sin documentación previa.'
  }
];

let currentView = 'landing';
let currentAudience = 'empresas';
let currentWizardStep = 1;
let lastGeneratedBrief = null;
let selectedCandidateForEscrow = null;

function fmtEur(n) {
  return Math.round(n).toLocaleString('es-ES') + ' €';
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

/* Navigation */
function setView(viewName) {
  currentView = viewName;
  document.querySelectorAll('.view-section').forEach((s) => s.classList.remove('active'));
  const target = document.getElementById('view-' + viewName);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === viewName);
  });

  if (viewName === 'brief') updateBriefPreview();
  if (viewName === 'top3') renderTop3();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* Dual Landing Switcher */
function setAudience(aud) {
  currentAudience = aud;
  document.getElementById('sw-empresas').classList.toggle('active', aud === 'empresas');
  document.getElementById('sw-proveedores').classList.toggle('active', aud === 'proveedores');

  const isEmp = aud === 'empresas';
  document.getElementById('hero-empresas').style.display = isEmp ? 'block' : 'none';
  document.getElementById('hero-proveedores').style.display = isEmp ? 'none' : 'block';
  document.getElementById('spec-empresas').style.display = isEmp ? 'block' : 'none';
  document.getElementById('spec-proveedores').style.display = isEmp ? 'none' : 'block';
  document.getElementById('section-empresas-body').style.display = isEmp ? 'block' : 'none';
  document.getElementById('section-proveedores-body').style.display = isEmp ? 'none' : 'block';
}

/* AI Brief Builder Wizard */
function setWizardStep(step) {
  currentWizardStep = Math.max(1, Math.min(4, step));
  document.querySelectorAll('.form-step').forEach((el, idx) => {
    el.classList.toggle('active', idx + 1 === currentWizardStep);
  });
  document.querySelectorAll('.w-step').forEach((el, idx) => {
    el.classList.toggle('active', idx + 1 === currentWizardStep);
  });
  document.getElementById('btn-w-prev').style.visibility = currentWizardStep === 1 ? 'hidden' : 'visible';
  document.getElementById('btn-w-next').textContent =
    currentWizardStep === 4 ? 'Ver Top 3 Simulado →' : 'Siguiente bloque →';
  updateBriefPreview();
}

function nextWizardStep() {
  if (currentWizardStep < 4) {
    setWizardStep(currentWizardStep + 1);
  } else {
    setView('top3');
    showToast('Pliego evaluado contra 30 boutiques verificadas — Top 3 listo');
  }
}

function loadBriefPreset(key) {
  const p = BRIEF_PRESETS[key];
  if (!p) return;
  document.getElementById('b-sector').value = p.companySector;
  document.getElementById('b-pain').value = p.processPain;
  document.getElementById('b-cost').value = p.painCost;
  document.getElementById('b-kpi').value = p.successMetric;
  document.getElementById('b-erp').value = p.erpSystem;
  document.getElementById('b-infra').value = p.infraMode;
  document.getElementById('b-format').value = p.dataFormat;
  document.getElementById('b-users').value = p.usersCount;
  document.getElementById('b-sec').value = p.securityReq;
  document.getElementById('b-owner').value = p.ownerTime;
  document.getElementById('b-weeks').value = p.targetWeeks;
  document.getElementById('b-budget').value = p.budgetBand;
  document.getElementById('b-decider').value = p.deciderReady;
  document.getElementById('b-commit').value = p.commitmentMode;
  updateBriefPreview();
  showToast('Caso real cargado en el AI Brief Builder');
}

function computeBriefData() {
  const sector = document.getElementById('b-sector').value.trim() || 'PYME B2B Industrial (60 empleados)';
  const pain = document.getElementById('b-pain').value.trim() || 'Proceso operativo manual con cuellos de botella en gestión documental.';
  const cost = document.getElementById('b-cost').value.trim() || 'Horas administrativas repetitivas y errores de transcripción.';
  const kpi = document.getElementById('b-kpi').value.trim() || 'Reducir en ≥ 75 % el tiempo manual de procesamiento con tasa de error < 2 %.';
  const erp = document.getElementById('b-erp').value.trim() || 'ERP Corporativo';
  const infra = document.getElementById('b-infra').value;
  const format = document.getElementById('b-format').value.trim() || 'PDFs y hojas Excel';
  const users = document.getElementById('b-users').value.trim() || 'Equipo operativo interno (5–10 usuarios)';
  const sec = document.getElementById('b-sec').value.trim() || 'RGPD UE en infraestructura europea';
  const owner = document.getElementById('b-owner').value.trim() || 'Responsable interno designado (2 h/sem)';
  const weeks = parseInt(document.getElementById('b-weeks').value, 10) || 8;
  const budgetBand = document.getElementById('b-budget').value;
  const decider = document.getElementById('b-decider').value;
  const commit = document.getElementById('b-commit').value;

  let baseMid = 26000;
  let bandLabel = '20.000 € – 35.000 €';
  if (budgetBand === '15000-25000') {
    baseMid = 19500;
    bandLabel = '15.000 € – 25.000 €';
  } else if (budgetBand === '35000-55000') {
    baseMid = 42000;
    bandLabel = '35.000 € – 55.000 €';
  }

  const isOnPremUnknown = infra === 'onprem_unknown';
  const estimatedMid = isOnPremUnknown ? Math.round(baseMid * 1.08 / 500) * 500 : baseMid;
  const estLow = Math.round(estimatedMid * 0.85 / 500) * 500;
  const estHigh = Math.round(estimatedMid * 1.15 / 500) * 500;

  // Mom Test Pain Score (0-20)
  let painScore = 6;
  if (cost.length > 35 && /\d/.test(cost)) painScore += 5;
  else if (cost.length > 15) painScore += 3;
  if (kpi.length > 25) painScore += 3;
  if (decider === 'yes_ceo_coo') painScore += 4;
  else if (decider === 'committee') painScore += 2;
  if (commit === 'deposit_300') painScore += 2;
  else painScore += 1;
  painScore = Math.min(20, painScore);

  const milestones = [
    { num: 1, pct: 20, name: 'Descubrimiento, Accesos y Arquitectura Validada', eur: estimatedMid * 0.2, week: 'Sem. 1–2' },
    { num: 2, pct: 40, name: 'Núcleo Funcional IA / Automatización en Staging', eur: estimatedMid * 0.4, week: `Sem. 3–${Math.max(4, weeks - 3)}` },
    { num: 3, pct: 30, name: `Integración End-to-End (${erp}) y Pruebas UAT`, eur: estimatedMid * 0.3, week: `Sem. ${Math.max(5, weeks - 2)}–${weeks - 1}` },
    { num: 4, pct: 10, name: 'Puesta en Producción, Formación y Estabilidad 15d', eur: estimatedMid * 0.1, week: `Sem. ${weeks}` }
  ];

  const technicalRiskClause = isOnPremUnknown
    ? `SUPUESTO CRÍTICO A VALIDAR EN HITO 1: El acceso API/BD a ${erp} en servidor local no está confirmado. El Hito 1 incluye auditoría de conectividad con cláusula de salida limpia si existiera bloqueo insalvable.`
    : `CONECTIVIDAD FAVORABLE: ${erp} en entorno cloud con API documentada; se exigirá entorno sandbox al cliente antes del día 5 del Hito 1.`;

  const md = `# PLIEGO TÉCNICO ESTANDARIZADO (RFP LIGERO LANDU)
- **ID Reto:** LND-2026-042 (Anonimizado hasta selección Top 3)
- **Perfil Empresa:** ${sector}
- **Pain Score Cualificación:** ${painScore}/20 (${painScore >= 13 ? 'APTO PARA DISTRIBUCIÓN CURADA' : 'REQUIERE REVISIÓN DE PRESUPUESTO/DOLOR'})
- **Protocolo Compromiso:** ${commit === 'deposit_300' ? 'Depósito Reembolsable de Seriedad (300 € descontable del Hito 1 / devolución 100% en 24h si no encaja el Top 3)' : 'Compromiso Ejecutivo de Agenda de Decisión (< 10 días)'}

## 1. Contexto Operativo y Dolor Cuantificado
- **Proceso actual:** ${pain}
- **Impacto económico/operativo:** ${cost}

## 2. Objetivo de Negocio y KPI de Aceptación (Definition of Success)
- ${kpi}

## 3. Sistemas, Datos y Restricciones
- **Sistema central:** ${erp} (${isOnPremUnknown ? 'On-premise / API por validar' : 'Cloud con API disponible'})
- **Formatos de entrada:** ${format}
- **Usuarios y dedicación cliente:** ${users} | Sponsor: ${owner}
- **Seguridad y RGPD:** ${sec}
- **Alerta Arquitectónica:** ${technicalRiskClause}

## 4. Estructura Obligatoria de 4 Hitos en Escrow SEPA (20 / 40 / 30 / 10)
${milestones.map((m) => `- **Hito ${m.num} (${m.pct}% — ~${fmtEur(m.eur)} · ${m.week}):** ${m.name}`).join('\n')}

## 5. Parámetros de Licitación
- **Horquilla validada:** ${bandLabel} (Benchmark estimado Landu: ${fmtEur(estLow)} – ${fmtEur(estHigh)})
- **Plazo objetivo:** ${weeks} semanas
- **Garantía mínima exigida:** 4 semanas correctivas post-producción + Silencio Positivo 5 días hábiles + Mediación Técnica 72 h.`;

  return {
    sector, pain, cost, kpi, erp, isOnPremUnknown, format, users, sec, owner,
    weeks, bandLabel, estimatedMid, estLow, estHigh, painScore, milestones, technicalRiskClause, commit, md
  };
}

function updateBriefPreview() {
  const d = computeBriefData();
  lastGeneratedBrief = d;

  const badge = document.getElementById('rfp-pain-badge');
  if (d.painScore >= 13) {
    badge.className = 'badge badge-forest';
    badge.textContent = `Pain Score ${d.painScore}/20 · Apto Top 3`;
  } else {
    badge.className = 'badge badge-amber';
    badge.textContent = `Pain Score ${d.painScore}/20 · Refinar Dolor`;
  }

  document.getElementById('rfp-benchmark').textContent = `${fmtEur(d.estLow)} – ${fmtEur(d.estHigh)}`;

  const preview = document.getElementById('rfp-live-html');
  preview.innerHTML = `
    <h4>1. Contexto y KPI de Éxito (Anonimizado)</h4>
    <p><strong>Perfil:</strong> ${escapeHtml(d.sector)}</p>
    <p><strong>Dolor:</strong> ${escapeHtml(d.pain)}</p>
    <p><strong>Coste actual:</strong> ${escapeHtml(d.cost)}</p>
    <p><strong>KPI objetivo:</strong> ${escapeHtml(d.kpi)}</p>

    <h4>2. Integraciones y Alerta Arquitectónica</h4>
    <ul>
      <li><strong>Sistemas:</strong> ${escapeHtml(d.erp)} · <strong>Entrada:</strong> ${escapeHtml(d.format)}</li>
      <li><strong>Seguridad:</strong> ${escapeHtml(d.sec)}</li>
      <li><strong>Riesgo detectado por IA:</strong> ${escapeHtml(d.technicalRiskClause)}</li>
    </ul>

    <h4>3. Calendario Estándar de 4 Hitos en Escrow (20 / 40 / 30 / 10)</h4>
    <div class="milestone-mini-grid">
      ${d.milestones.map((m) => `
        <div class="milestone-mini">
          <strong>Hito ${m.num} (${m.pct}%) · ${m.week}</strong>
          <span>~${fmtEur(m.eur)}</span>
          <p style="font-size:0.74rem;margin:3px 0 0;">${escapeHtml(m.name)}</p>
        </div>
      `).join('')}
    </div>

    <h4>4. Reglas de Gobernanza Landu</h4>
    <p>Garantía correctiva mínima 4 semanas · Validación con silencio positivo en 5 días hábiles · Mediación técnica vinculante en 72 h · Paridad tarifaria verificada.</p>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function copyBriefMarkdown() {
  if (!lastGeneratedBrief) updateBriefPreview();
  navigator.clipboard.writeText(lastGeneratedBrief.md).then(() => {
    showToast('Pliego técnico Markdown copiado al portapapeles');
  }).catch(() => {
    showToast('Pliego listo — usa Descargar .md si el navegador bloquea el portapapeles');
  });
}

function downloadBriefMarkdown() {
  if (!lastGeneratedBrief) updateBriefPreview();
  const blob = new Blob([lastGeneratedBrief.md], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'landu_pliego_estandarizado_LND042.md';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Archivo landu_pliego_estandarizado_LND042.md descargado');
}

/* Top 3 Comparator Rendering */
function renderTop3() {
  if (!lastGeneratedBrief) updateBriefPreview();
  const brief = lastGeneratedBrief;

  document.getElementById('top3-challenge-banner').innerHTML = `
    <strong>Reto Activo:</strong> ${escapeHtml(brief.sector)} — Integración ${escapeHtml(brief.erp)} ·
    <strong>Benchmark:</strong> ${fmtEur(brief.estLow)}–${fmtEur(brief.estHigh)} ·
    <strong>6 propuestas recibidas en 4,2 días</strong> (1 descalificada por KO de sobreprecio, 2 descartadas por rúbrica) → <strong>Top 3 Finalistas</strong>.
  `;

  const container = document.getElementById('top3-cards-grid');
  container.innerHTML = TOP3_CANDIDATES.map((c) => {
    const price = Math.round((brief.estimatedMid * c.priceFactor) / 250) * 250;
    const weeks = Math.max(4, brief.weeks + c.weeksOffset);
    const parityDiff = Math.round(((c.blendedRate / c.declaredRate) - 1) * 100);
    return `
      <article class="candidate-card ${c.recommended ? 'recommended' : ''}">
        <div>
          <div class="cand-top">
            <div>
              <span class="badge ${c.recommended ? 'badge-forest' : 'badge-amber'}" style="margin-bottom:8px;">${c.badge}</span>
              <h3 style="margin:0;font-size:1.05rem;">${c.code}</h3>
              <div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">${c.city}</div>
            </div>
            <div class="cand-score-box">
              <div class="cand-score-val">${c.totalScore.toFixed(1).replace('.', ',')}</div>
              <div class="cand-score-sub">/ 100 pts</div>
            </div>
          </div>

          <div class="cand-price" style="margin:14px 0;">
            <div>${fmtEur(price)} <span>precio cerrado</span></div>
            <span>${weeks} sem.</span>
          </div>

          <div class="rubric-bars" style="margin-bottom:14px;">
            ${renderBar('Adecuación Técnica y Casos (35)', c.scores.tech, 35)}
            ${renderBar('Historial Bayesiano Landu (25)', c.scores.hist, 25)}
            ${renderBar('Viabilidad y Paridad (25)', c.scores.viab, 25)}
            ${renderBar('Claridad Hitos y Riesgos (15)', c.scores.clar, 15)}
          </div>

          <div style="font-size:0.8rem;color:var(--ink-secondary);margin-bottom:12px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <div><strong>Run Cost:</strong> ~${c.runCost} €/mes</div>
            <div><strong>Inicio:</strong> ${c.startIn}</div>
            <div><strong>Garantía:</strong> ${c.warrantyWeeks} semanas</div>
            <div><strong>Paridad:</strong> Verificada (+${parityDiff}%)</div>
          </div>

          <div class="cand-verdict" style="margin-bottom:10px;">
            <strong>Veredicto Imparcial Landu</strong>
            ${c.verdict}
          </div>

          <div class="cand-risk">
            <strong>Riesgo a vigilar:</strong> ${c.risk}
          </div>
        </div>

        <button class="btn ${c.recommended ? 'btn-primary' : 'btn-outline'}" style="width:100%;" onclick="openEscrowModal('${c.id}', ${price}, ${weeks})">
          Elegir y Configurar Escrow →
        </button>
      </article>
    `;
  }).join('');

  // Render homogeneous comparison table
  const tbody = document.getElementById('top3-matrix-body');
  const prices = TOP3_CANDIDATES.map((c) => Math.round((brief.estimatedMid * c.priceFactor) / 250) * 250);
  tbody.innerHTML = `
    <tr>
      <td><strong>Precio Cerrado Total (sin IVA)</strong></td>
      <td class="col-highlight"><strong>${fmtEur(prices[0])}</strong></td>
      <td>${fmtEur(prices[1])}</td>
      <td>${fmtEur(prices[2])}</td>
    </tr>
    <tr>
      <td><strong>Desembolso Hito 1 en Escrow (20 %)</strong></td>
      <td class="col-highlight">${fmtEur(prices[0] * 0.2)}</td>
      <td>${fmtEur(prices[1] * 0.2)}</td>
      <td>${fmtEur(prices[2] * 0.2)}</td>
    </tr>
    <tr>
      <td><strong>Enfoque Arquitectónico</strong></td>
      <td class="col-highlight">${TOP3_CANDIDATES[0].architecture}</td>
      <td>${TOP3_CANDIDATES[1].architecture}</td>
      <td>${TOP3_CANDIDATES[2].architecture}</td>
    </tr>
    <tr>
      <td><strong>Tarifa Implícita vs. Declarada</strong></td>
      <td class="col-highlight">${TOP3_CANDIDATES[0].blendedRate} €/h (base ${TOP3_CANDIDATES[0].declaredRate} €/h) ✓</td>
      <td>${TOP3_CANDIDATES[1].blendedRate} €/h (base ${TOP3_CANDIDATES[1].declaredRate} €/h) ✓</td>
      <td>${TOP3_CANDIDATES[2].blendedRate} €/h (base ${TOP3_CANDIDATES[2].declaredRate} €/h) ✓</td>
    </tr>
    <tr>
      <td><strong>Coste Recurrente Post-Entrega</strong></td>
      <td class="col-highlight">~${TOP3_CANDIDATES[0].runCost} €/mes</td>
      <td>~${TOP3_CANDIDATES[1].runCost} €/mes</td>
      <td>~${TOP3_CANDIDATES[2].runCost} €/mes</td>
    </tr>
  `;
}

function renderBar(label, val, max) {
  const pct = Math.min(100, Math.round((val / max) * 100));
  return `
    <div class="r-bar-row">
      <div class="r-bar-head">
        <span>${label}</span>
        <strong style="font-family:var(--font-mono);color:var(--ink-primary);">${val.toFixed(1).replace('.', ',')}/${max}</strong>
      </div>
      <div class="r-bar-track"><div class="r-bar-fill" style="width:${pct}%"></div></div>
    </div>
  `;
}

/* Escrow & SOW Modal */
function openEscrowModal(candId, price, weeks) {
  const cand = TOP3_CANDIDATES.find((c) => c.id === candId);
  if (!cand) return;
  selectedCandidateForEscrow = { cand, price, weeks };

  const h1 = price * 0.2;
  const h2 = price * 0.4;
  const h3 = price * 0.3;
  const h4 = price * 0.1;
  const discountDeposit = lastGeneratedBrief && lastGeneratedBrief.commit === 'deposit_300' ? 300 : 0;

  document.getElementById('modal-escrow-title').textContent = `Activación MSA/SOW y Escrow SEPA — ${cand.code}`;
  document.getElementById('modal-escrow-body').innerHTML = `
    <p style="font-size:0.86rem;color:var(--ink-secondary);margin-top:0;">
      Al confirmar la adjudicación, Landu desbloquea los datos de identidad de <strong>${cand.code}</strong>, emite el Contrato Marco Bilateral (MSA + SOW) y genera un IBAN virtual segregado (vIBAN SEPA) exclusivamente para el Hito 1.
    </p>

    <div class="table-wrap" style="margin:16px 0;">
      <table class="clean-table">
        <thead>
          <tr>
            <th>Hito</th>
            <th>Entregable Binario</th>
            <th>Depósito SEPA</th>
            <th>Liberación</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Hito 1 (20%)</strong></td>
            <td>Auditoría accesos, arquitectura y prototipo validado</td>
            <td style="font-family:var(--font-mono);"><strong>${fmtEur(h1 - discountDeposit)}</strong>${discountDeposit ? '<br><span style="font-size:0.72rem;color:var(--accent-forest);">(-300 € depósito descontado)</span>' : ''}</td>
            <td>Acta firmada o silencio positivo 5 días hábiles</td>
          </tr>
          <tr>
            <td><strong>Hito 2 (40%)</strong></td>
            <td>Núcleo funcional IA en staging con datos reales</td>
            <td style="font-family:var(--font-mono);">${fmtEur(h2)}</td>
            <td>Tras validación Hito 1</td>
          </tr>
          <tr>
            <td><strong>Hito 3 (30%)</strong></td>
            <td>Integración E2E y pruebas de aceptación (UAT)</td>
            <td style="font-family:var(--font-mono);">${fmtEur(h3)}</td>
            <td>Tras validación Hito 2</td>
          </tr>
          <tr>
            <td><strong>Hito 4 (10%)</strong></td>
            <td>Producción estable 15 días + formación</td>
            <td style="font-family:var(--font-mono);">${fmtEur(h4)}</td>
            <td>Cierre y apertura garantía ${cand.warrantyWeeks} sem.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div style="background:var(--accent-forest-soft);border-radius:8px;padding:14px;font-size:0.82rem;color:var(--ink-primary);">
      <strong>Blindaje Landu incluido sin coste para el cliente:</strong><br/>
      • Propiedad Intelectual 100 % transferida al cliente al liquidarse cada hito.<br/>
      • Comisión de éxito del 10 % (${fmtEur(price * 0.1)} total) descontada exclusivamente al proveedor al liberar cada hito.<br/>
      • Mediación Técnica Independiente en ≤ 72 horas ante cualquier discrepancia de alcance.
    </div>
  `;

  document.getElementById('modal-escrow').classList.add('open');
}

function closeEscrowModal() {
  document.getElementById('modal-escrow').classList.remove('open');
}

function confirmEscrowSimulation() {
  closeEscrowModal();
  showToast('Borrador MSA/SOW + orden vIBAN Hito 1 generados correctamente');
}

/* Founding Partner Onboarding Form */
function submitProviderApplication(ev) {
  ev.preventDefault();
  const name = document.getElementById('p-name').value.trim();
  const team = parseInt(document.getElementById('p-team').value, 10) || 0;
  const senior = parseInt(document.getElementById('p-senior').value, 10) || 0;
  const rate = parseFloat(document.getElementById('p-rate').value) || 0;
  const stack = document.getElementById('p-stack').value.trim();
  const refs = document.getElementById('p-refs').value;
  const rc = document.getElementById('p-rc').checked;

  const box = document.getElementById('provider-result-box');
  let issues = [];
  if (team < 5 || team > 35) issues.push('El foco Founding Partner Fase 1 prioriza boutiques de 6 a 25–30 personas.');
  if (senior < 45) issues.push('Se exige ≥ 50 % de perfiles senior en producción.');
  if (refs !== 'yes') issues.push('Es obligatorio facilitar 2 clientes previos para verificación telefónica de 10 min.');
  if (!rc) issues.push('Se requiere Seguro RC Profesional ≥ 300.000 € antes del primer cobro.');

  box.style.display = 'block';
  if (issues.length === 0) {
    box.innerHTML = `
      <div class="badge badge-forest" style="margin-bottom:8px;">PRE-CUALIFICADA COMO FOUNDING PARTNER</div>
      <p style="margin:0 0 8px;font-size:0.85rem;"><strong>${escapeHtml(name)}</strong> cumple todos los requisitos duros (equipo ${team} pers., ${senior}% senior, tarifa base registrada ${rate} €/h para paridad, stack: ${escapeHtml(stack)}).</p>
      <p style="margin:0;font-size:0.8rem;color:var(--ink-secondary);">Siguiente paso Lean: llamada de 15 min + verificación telefónica de las 2 referencias + alta KYB anticipada en pasarela SEPA.</p>
    `;
    showToast('Solicitud Founding Partner pre-cualificada con éxito');
  } else {
    box.innerHTML = `
      <div class="badge badge-amber" style="margin-bottom:8px;">REVISIÓN MANUAL REQUERIDA</div>
      <ul style="margin:4px 0 0;padding-left:18px;font-size:0.82rem;color:var(--ink-secondary);">
        ${issues.map((i) => `<li>${i}</li>`).join('')}
      </ul>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setAudience('empresas');
  loadBriefPreset('distribucion');
  setWizardStep(1);
});

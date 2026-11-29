import { VerticalPackSchema, type VerticalPack } from '../vertical-pack.schema.js';

/**
 * Beachhead #1 Vertical Pack:
 * Automatización Operativa, Integraciones ERP e IA Aplicada para PYMEs en España.
 */
export const AUTOMATION_AI_ES_PACK: VerticalPack = VerticalPackSchema.parse({
  id: 'automation-ai-es',
  version: 1,
  displayName: 'Automatización Operativa, APIs ERP e IA Aplicada (España)',
  targetCountry: 'ES',
  ticketBandEur: {
    min: 15_000,
    max: 45_000,
  },
  knockoutRules: {
    maxBudgetOverrunRatio: 1.2,      // KO-1: > 120% del techo presupuestario
    maxDurationOverrunRatio: 1.35,   // KO-2: > 135% del plazo objetivo
    minWarrantyWeeks: 4,             // KO-3: mínimo 4 semanas de garantía correctiva
    requireEscrowAcceptance: true,   // KO-3: aceptación obligatoria de pagos Escrow
    requireNamedSeniorTeam: true,    // KO-4: equipo nominal y horas por perfil
  },
  rubricWeights: {
    technicalFit: 35,
    verifiedHistory: 25,
    planAndBudgetViability: 25,
    clarityAndRiskMitigation: 15,
  },
  parityPolicy: {
    toleranceRatio: 1.05,            // +5% tolerancia natural por mezcla de seniority
    moderatePenaltyPoints: 5,        // -5 pts entre +5% y +12%
    severeOverrunRatio: 1.12,        // > +12% indicio claro de repercutir comisión 10%
    severePenaltyPoints: 10,         // -10 pts penalización fuerte
  },
  defaultMilestones: [
    {
      number: 1,
      weightPct: 20,
      title: 'Descubrimiento Técnico, Accesos y Arquitectura Validada',
      acceptanceCriteria:
        'Documento de arquitectura cerrado, accesos API/ERP verificados en sandbox y prototipo funcional validado (incluye cláusula de salida limpia si existe bloqueo técnico insalvable).',
    },
    {
      number: 2,
      weightPct: 40,
      title: 'Desarrollo del Núcleo Funcional IA / Automatización en Staging',
      acceptanceCriteria:
        'Pipeline desplegado en entorno staging UE ejecutando casos reales anonimizados con logs auditables y métricas preliminares de precisión.',
    },
    {
      number: 3,
      weightPct: 30,
      title: 'Integración End-to-End, Pruebas de Usuario (UAT) y Documentación',
      acceptanceCriteria:
        'Integración completa verificada contra KPIs binarios del pliego y aprobación de usuarios clave en UAT.',
    },
    {
      number: 4,
      weightPct: 10,
      title: 'Puesta en Producción, Formación y Estabilidad 15 Días',
      acceptanceCriteria:
        'Sistema operando en producción durante 15 días naturales sin incidencias críticas bloqueantes, manuales entregados y apertura de garantía correctiva.',
    },
  ],
});

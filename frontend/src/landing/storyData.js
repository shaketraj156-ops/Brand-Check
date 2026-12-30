/**
 * Copy used by the landing story. Keep it true: each statement here must match what the
 * backend and AI service actually do.
 */
export const CAPABILITIES = [
  'Multi-format knowledge ingestion',
  'Administrator approval',
  'Deterministic rule layer',
  'LLM review layer',
  'Explainable findings with sources',
  'Intent-preserving suggestions',
  'Compliance score',
  'Reviewer approval',
  'Audit log',
  'Insights and analytics',
];

export const TOTAL_SCENES = 7;

/** `vh` is the scroll length of a scene; `liteVh` is used on phones. */
export const SCENES = [
  { id: 'boot', name: 'Boot', vh: 150, liteVh: 130 },
  { id: 'exploded', name: 'Exploded view', vh: 250, liteVh: 200 },
  { id: 'lock', name: 'Target lock', vh: 250, liteVh: 200 },
  { id: 'tunnel', name: 'Ring tunnel', vh: 400, liteVh: 320 },
  { id: 'graph', name: 'Source graph', vh: 250, liteVh: 200 },
  { id: 'authorize', name: 'Human authorization', vh: 230, liteVh: 200 },
  { id: 'audit', name: 'Audit trail', vh: 270, liteVh: 220 },
  { id: 'outro', name: 'Verified badge', vh: 170, liteVh: 150 },
];

export const LAYERS = [
  {
    id: 'text',
    name: 'Text',
    detail: 'The words, checked against approved and banned terms.',
  },
  {
    id: 'claims',
    name: 'Claims',
    detail: 'Statements that need an approved fact behind them.',
  },
  {
    id: 'tone',
    name: 'Tone',
    detail: 'How the draft sounds next to your approved voice.',
  },
  {
    id: 'disclosures',
    name: 'Disclosures',
    detail: 'Required statements that must not go missing.',
  },
];

export const FINDINGS = [
  {
    id: 'a',
    phrase: 'cheap',
    ruleId: 'Rule #08',
    severity: 'ERROR',
    status: 'Approved rule found',
    note: 'Refer to pricing as value-driven or accessible, never “cheap”.',
  },
  {
    id: 'b',
    phrase: '100% guaranteed',
    ruleId: 'No rule ID',
    severity: 'WARNING',
    status: 'Unverifiable',
    note: 'No approved source supports this claim, so it is flagged for a person to decide.',
  },
];

/** The 9 values of KnowledgeType in the Prisma schema. */
export const CATEGORIES = [
  'Rules',
  'Tone',
  'Approved terms',
  'Banned terms',
  'Facts',
  'Claims',
  'Visual',
  'Accessibility',
  'Disclosures',
];

/** Real AuditEvent actions written by the backend, in the order a draft meets them. */
export const AUDIT_EVENTS = [
  'invitation.created',
  'invitation.accepted',
  'DOCUMENT_UPLOADED',
  'KNOWLEDGE_CREATED',
  'KNOWLEDGE_UPDATED',
  'KNOWLEDGE_APPROVED',
  'DRAFT_CREATED',
  'DRAFT_COMPLIANCE_CHECKED',
  'DRAFT_SUBMITTED_FOR_REVIEW',
  'DRAFT_APPROVED',
];

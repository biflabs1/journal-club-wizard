/**
 * OpenAI Strict Structured Output schemas.
 *
 * EVIDENCE_MAP_JSON_SCHEMA mirrors the EvidenceMap TypeScript interface in types.ts.
 * All optional TS fields are represented as anyOf[type, null] so the model must
 * always return the key (as null when data are absent) rather than omitting it.
 * This guarantees a stable, predictable shape from every distillation call.
 *
 * ANALYZE_RESPONSE_JSON_SCHEMA is used by /api/analyze to eliminate fragile
 * text-marker parsing and return clean { feedback, slide_markdown } objects.
 */

// ---------------------------------------------------------------------------
// Shared sub-schemas
// ---------------------------------------------------------------------------

const evidenceQuoteSchema = {
  type: "object",
  properties: {
    quote: { type: "string" },
    source_hint: { anyOf: [{ type: "string" }, { type: "null" }] },
  },
  required: ["quote", "source_hint"],
  additionalProperties: false,
};

const quotesArrayOrNull = {
  anyOf: [
    { type: "array", items: evidenceQuoteSchema },
    { type: "null" },
  ],
};

const stringOrNull = { anyOf: [{ type: "string" }, { type: "null" }] };
const stringArrayOrNull = {
  anyOf: [{ type: "array", items: { type: "string" } }, { type: "null" }],
};

// ---------------------------------------------------------------------------
// EvidenceMap strict JSON Schema
// ---------------------------------------------------------------------------

export const EVIDENCE_MAP_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    extracted_at: { type: "string" },
    model: stringOrNull,

    meta: {
      anyOf: [
        {
          type: "object",
          properties: {
            title: stringOrNull,
            authors: stringArrayOrNull,
            journal: stringOrNull,
            year: stringOrNull,
            doi: stringOrNull,
            url: stringOrNull,
          },
          required: ["title", "authors", "journal", "year", "doi", "url"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    pico: {
      anyOf: [
        {
          type: "object",
          properties: {
            clinical_question: stringOrNull,
            clinical_relevance: stringOrNull,
            population: stringOrNull,
            intervention: stringOrNull,
            comparator: stringOrNull,
            primary_outcome: stringOrNull,
            secondary_outcomes: stringArrayOrNull,
            outcome_type: stringOrNull,
            quotes: quotesArrayOrNull,
          },
          required: [
            "clinical_question",
            "clinical_relevance",
            "population",
            "intervention",
            "comparator",
            "primary_outcome",
            "secondary_outcomes",
            "outcome_type",
            "quotes",
          ],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    design: {
      anyOf: [
        {
          type: "object",
          properties: {
            design_type: stringOrNull,
            setting: stringOrNull,
            timeframe: stringOrNull,
            strengths: stringArrayOrNull,
            limitations: stringArrayOrNull,
            alternative_designs: {
              anyOf: [
                {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      design: { type: "string" },
                      tradeoffs: stringOrNull,
                    },
                    required: ["design", "tradeoffs"],
                    additionalProperties: false,
                  },
                },
                { type: "null" },
              ],
            },
            quotes: quotesArrayOrNull,
          },
          required: [
            "design_type",
            "setting",
            "timeframe",
            "strengths",
            "limitations",
            "alternative_designs",
            "quotes",
          ],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    methods: {
      anyOf: [
        {
          type: "object",
          properties: {
            inclusion: stringArrayOrNull,
            exclusion: stringArrayOrNull,
            intervention_definition: stringOrNull,
            comparator_definition: stringOrNull,
            outcome_measurement: stringOrNull,
            cointerventions_confounding: stringOrNull,
            randomization_blinding: stringOrNull,
            quotes: quotesArrayOrNull,
          },
          required: [
            "inclusion",
            "exclusion",
            "intervention_definition",
            "comparator_definition",
            "outcome_measurement",
            "cointerventions_confounding",
            "randomization_blinding",
            "quotes",
          ],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    statistics: {
      anyOf: [
        {
          type: "object",
          properties: {
            primary_outcome_type: stringOrNull,
            primary_analysis: stringOrNull,
            assumptions: stringArrayOrNull,
            what_it_can_tell: stringArrayOrNull,
            what_it_cannot_tell: stringArrayOrNull,
            quotes: quotesArrayOrNull,
          },
          required: [
            "primary_outcome_type",
            "primary_analysis",
            "assumptions",
            "what_it_can_tell",
            "what_it_cannot_tell",
            "quotes",
          ],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    power_precision: {
      anyOf: [
        {
          type: "object",
          properties: {
            power_calc: stringOrNull,
            ci_notes: stringOrNull,
            clinical_vs_statistical: stringOrNull,
            quotes: quotesArrayOrNull,
          },
          required: ["power_calc", "ci_notes", "clinical_vs_statistical", "quotes"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    results: {
      anyOf: [
        {
          type: "object",
          properties: {
            sample_size: stringOrNull,
            follow_up: stringOrNull,
            primary_result: {
              anyOf: [
                {
                  type: "object",
                  properties: {
                    effect: stringOrNull,
                    ci: stringOrNull,
                    p_value: stringOrNull,
                    absolute_effect: stringOrNull,
                    nnt: stringOrNull,
                  },
                  required: ["effect", "ci", "p_value", "absolute_effect", "nnt"],
                  additionalProperties: false,
                },
                { type: "null" },
              ],
            },
            secondary_results: stringArrayOrNull,
            adverse_events: stringArrayOrNull,
            quotes: quotesArrayOrNull,
          },
          required: [
            "sample_size",
            "follow_up",
            "primary_result",
            "secondary_results",
            "adverse_events",
            "quotes",
          ],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    bias_and_limitations: {
      anyOf: [
        {
          type: "object",
          properties: {
            major_biases: {
              anyOf: [
                {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      mechanism: stringOrNull,
                      direction: stringOrNull,
                      clinical_impact: stringOrNull,
                      quote: {
                        anyOf: [evidenceQuoteSchema, { type: "null" }],
                      },
                    },
                    required: [
                      "name",
                      "mechanism",
                      "direction",
                      "clinical_impact",
                      "quote",
                    ],
                    additionalProperties: false,
                  },
                },
                { type: "null" },
              ],
            },
            limitations: stringArrayOrNull,
            quotes: quotesArrayOrNull,
          },
          required: ["major_biases", "limitations", "quotes"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },

    external_validity: {
      anyOf: [
        {
          type: "object",
          properties: {
            applies_to: stringArrayOrNull,
            does_not_apply_to: stringArrayOrNull,
            notes: stringOrNull,
            quotes: quotesArrayOrNull,
          },
          required: ["applies_to", "does_not_apply_to", "notes", "quotes"],
          additionalProperties: false,
        },
        { type: "null" },
      ],
    },
  },
  required: [
    "extracted_at",
    "model",
    "meta",
    "pico",
    "design",
    "methods",
    "statistics",
    "power_precision",
    "results",
    "bias_and_limitations",
    "external_validity",
  ],
  additionalProperties: false,
};

// ---------------------------------------------------------------------------
// Analyze response strict JSON Schema
// Used by /api/analyze to return { feedback, slide_markdown } cleanly.
// ---------------------------------------------------------------------------

export const ANALYZE_RESPONSE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    coach_feedback: { type: "string" },
    slide_markdown: { anyOf: [{ type: "string" }, { type: "null" }] },
    status: { type: "string", enum: ["approved", "needs_work"] },
    socratic_queue: {
      type: "array",
      items: { type: "string" },
    },
    current_focus: { anyOf: [{ type: "string" }, { type: "null" }] },
  },
  required: [
    "coach_feedback",
    "slide_markdown",
    "status",
    "socratic_queue",
    "current_focus",
  ],
  additionalProperties: false,
};

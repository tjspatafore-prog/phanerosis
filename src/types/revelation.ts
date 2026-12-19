import { z } from 'zod';

export const DISCOVERY_LENSES = ['topical', 'categorical', 'multi-connection'] as const;
export const DiscoveryLensSchema = z.enum(DISCOVERY_LENSES);
export type DiscoveryLens = z.infer<typeof DiscoveryLensSchema>;

export const TOPICAL_THEMES = [
  'Righteousness',
  'Prophecy',
  'Blood',
  'Christ',
  'Names',
  'Covenant & Faith',
  'Face & Image',
  'Breath & Spirit',
  'Kingdom Paradox',
  'The Tree & The Cross',
] as const;
export const TopicalThemeSchema = z.enum(TOPICAL_THEMES);
export type TopicalTheme = z.infer<typeof TopicalThemeSchema>;

export const CATEGORICAL_THEMES = [
  'People',
  'Places',
  'Old Testament',
  'The Law',
  'The Prophets',
  'The Writings',
  'New Testament',
  'Gospels & Epistles',
] as const;
export const CategoricalThemeSchema = z.enum(CATEGORICAL_THEMES);
export type CategoricalTheme = z.infer<typeof CategoricalThemeSchema>;

export const BIBLICAL_LANGUAGES = ['Hebrew', 'Greek', 'Aramaic'] as const;
export const BiblicalLanguageSchema = z.enum(BIBLICAL_LANGUAGES);
export type BiblicalLanguage = z.infer<typeof BiblicalLanguageSchema>;

export const TRANSLATIONS = ['KJV', 'ESV', 'NASB'] as const;
export type BibleTranslation = (typeof TRANSLATIONS)[number];

export const DEPTH_TIERS = ['Deep', 'Profound', 'Unsearchable'] as const;
export const DepthTierSchema = z.enum(DEPTH_TIERS);
export type DepthTier = z.infer<typeof DepthTierSchema>;

export const PROVIDER_IDS = ['google', 'openai', 'anthropic'] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export const MODEL_PRESET_IDS = ['gemini-neon-high', 'gpt-astra-6.3', 'fable-5.2'] as const;
export const ModelPresetIdSchema = z.enum(MODEL_PRESET_IDS);
export type ModelPresetId = z.infer<typeof ModelPresetIdSchema>;

export const REASONING_EFFORTS = ['medium', 'high', 'xhigh'] as const;
export const ReasoningEffortSchema = z.enum(REASONING_EFFORTS);
export type ReasoningEffort = z.infer<typeof ReasoningEffortSchema>;

export const ROUTING_MODES = ['auto', 'direct', 'gateway'] as const;
export const RoutingModeSchema = z.enum(ROUTING_MODES);
export type RoutingMode = z.infer<typeof RoutingModeSchema>;

export interface ModelPresetMeta {
  id: ModelPresetId;
  label: string;
  provider: ProviderId;
  providerLabel: string;
  directModelId: string;
  gatewayModelId: string;
  defaultReasoning: ReasoningEffort;
  description: string;
  keyPlaceholder: string;
  keyEnvHint: string;
}

export const MODEL_CATALOG: Record<ModelPresetId, ModelPresetMeta> = {
  'gemini-neon-high': {
    id: 'gemini-neon-high',
    label: 'Gemini Neon High',
    provider: 'google',
    providerLabel: 'Google AI',
    directModelId: 'gemini-4-neon',
    gatewayModelId: 'google/gemini-4-neon',
    defaultReasoning: 'high',
    description:
      'Google’s flagship multimodal reasoning model — swift, luminous synthesis across Hebrew & Greek roots.',
    keyPlaceholder: 'AIza...',
    keyEnvHint: 'GOOGLE_API_KEY / GEMINI_API_KEY',
  },
  'gpt-astra-6.3': {
    id: 'gpt-astra-6.3',
    label: 'GPT Astra 6.3',
    provider: 'openai',
    providerLabel: 'OpenAI',
    directModelId: 'gpt-6.3-astra',
    gatewayModelId: 'openai/gpt-6.3-astra',
    defaultReasoning: 'high',
    description:
      'OpenAI’s frontier reasoning engine — deep structural precision for multi-book cross-reference webs.',
    keyPlaceholder: 'sk-...',
    keyEnvHint: 'OPENAI_API_KEY',
  },
  'fable-5.2': {
    id: 'fable-5.2',
    label: 'Fable 5.2',
    provider: 'anthropic',
    providerLabel: 'Anthropic',
    directModelId: 'claude-fable-5.2',
    gatewayModelId: 'anthropic/claude-fable-5.2',
    defaultReasoning: 'high',
    description:
      'Anthropic’s poetic reasoning flagship — rich contemplative prose with deep textual fidelity.',
    keyPlaceholder: 'sk-ant-...',
    keyEnvHint: 'ANTHROPIC_API_KEY',
  },
};

export const LexiconEntrySchema = z.object({
  word: z.string().describe('Original Hebrew, Greek, or Aramaic script with vowel points where helpful'),
  transliteration: z.string().describe('Readable phonetic transliteration'),
  language: BiblicalLanguageSchema,
  strongs: z.string().describe('Accurate Strongs number like H5175 or G5319, or "Root family" if uncertain'),
  literalMeaning: z.string().describe('Concise literal definition'),
  wordPicture: z.string().describe('Deep word-picture, root family, or Septuagint/Aramaic nuance invisible in English'),
  keyOccurrences: z.array(z.string()).min(1).max(6).describe('Scripture references showcasing this word across the canon'),
});
export type LexiconEntry = z.infer<typeof LexiconEntrySchema>;

export const ScriptureAnchorSchema = z.object({
  reference: z.string().describe('Exact Bible reference, e.g. Numbers 21:8-9'),
  book: z.string().describe('Canonical book name, e.g. Numbers'),
  text: z.string().describe('Accurate verbatim scripture quote'),
  translation: z.string().describe('Translation used, e.g. KJV, ESV, or NASB'),
  roleInWeave: z.string().describe('Short label describing how this verse links into the canonical revelation'),
});
export type ScriptureAnchor = z.infer<typeof ScriptureAnchorSchema>;

export const ComparisonTableSchema = z.object({
  title: z.string(),
  leftHeader: z.string(),
  rightHeader: z.string(),
  rows: z.array(
    z.object({
      left: z.string(),
      right: z.string(),
    })
  ).min(2).max(10),
});
export type ComparisonTable = z.infer<typeof ComparisonTableSchema>;

export const OriginalLanguageSpotlightSchema = z.object({
  word: z.string(),
  transliteration: z.string(),
  language: BiblicalLanguageSchema,
  strongs: z.string().optional(),
  insight: z.string(),
});

export const UnveilingMovementSchema = z.object({
  number: z.number().int().min(1),
  heading: z.string().describe('Compelling, revealing heading summarizing this layer of discovery'),
  narrative: z.string().describe('Multi-paragraph exegetical unveiling in Phanerosis voice — contemplative, piercing, scripture-rich'),
  scriptures: z.array(
    z.object({
      reference: z.string(),
      quote: z.string(),
    })
  ).min(1).max(6),
  originalLanguageSpotlight: OriginalLanguageSpotlightSchema.optional(),
  comparisonTable: ComparisonTableSchema.optional(),
  progressionSteps: z.array(z.string()).optional(),
  keyTakeaway: z.string().describe('One unforgettable distilled sentence'),
});
export type UnveilingMovement = z.infer<typeof UnveilingMovementSchema>;

export const RevelationOutputSchema = z.object({
  title: z.string().describe('Poetic, profound revelation title'),
  subtitle: z.string().describe('Concise exegetical subtitle explaining the canonical bridge'),
  epigraph: z.string().describe('Opening piercing question or line in Phanerosis voice'),
  lens: DiscoveryLensSchema,
  topicalThemes: z.array(z.string()).min(1).max(5),
  categoricalThemes: z.array(z.string()).min(1).max(5),
  languages: z.array(BiblicalLanguageSchema).min(1).max(3),
  depthTier: DepthTierSchema,
  summary: z.string().describe('2-3 sentence invitation summarizing the hidden connection'),
  canonArc: z.array(ScriptureAnchorSchema).min(5).max(10).describe('Chronological/canonical anchors spanning OT and NT for visualization'),
  lexicon: z.array(LexiconEntrySchema).min(2).max(5),
  movements: z.array(UnveilingMovementSchema).min(4).max(7),
  epistemicNote: z.string().optional().describe('Honest scholarly distinction between explicit citations, linguistic roots, and typological meditation'),
  phanerosisReflection: z.string().describe('Closing contemplative reflection in Phanerosis voice — intimate, reverent, beckoning encounter over mere biography'),
  nextThreads: z.array(z.string()).length(3).describe('3 deeper follow-up revelation threads to explore next'),
});
export type RevelationOutput = z.infer<typeof RevelationOutputSchema>;

export interface Revelation extends RevelationOutput {
  id: string;
  isLiveGenerated?: boolean;
  createdAt?: string;
  modelLabel?: string;
}

export const LENS_META: Record<
  DiscoveryLens,
  { label: string; shortLabel: string; description: string; greek?: string }
> = {
  topical: {
    label: 'Topical Themes',
    shortLabel: 'Topical',
    description: 'Deep thematic veins — righteousness, blood, prophecy, names, Christ, and the face of God.',
    greek: 'θέμα',
  },
  categorical: {
    label: 'Categorical Themes',
    shortLabel: 'Categorical',
    description: 'Anchored through people, sacred places, the Law, the Prophets, the Writings, and the New Covenant.',
    greek: 'τάξις',
  },
  'multi-connection': {
    label: 'Multi-Connection Weaves',
    shortLabel: 'Multi-Connection',
    description: 'Truths scattered across millennia that remain invisible until five or more scriptures lock together.',
    greek: 'σύνδεσμος',
  },
};

export interface DiscoveryRequest {
  lens: DiscoveryLens;
  query: string;
  selectedThemes?: string[];
  selectedCategories?: string[];
  languages?: BiblicalLanguage[];
  translation?: BibleTranslation;
  modelPreset?: ModelPresetId;
  reasoningEffort?: ReasoningEffort;
  customModelId?: string;
  routingMode?: RoutingMode;
}

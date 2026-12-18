/**
 * Model catalog: every price here traces to an official page listed in
 * PRICING_SOURCES.md. Prices are USD per 1M tokens, standard tier, short context.
 */
export const PRICES_CHECKED_ON = "2026-12-18";

export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";

/** 1 = Frontier, 2 = Strong, 3 = Efficient, 4 = Light. See MODEL_TIERS.md. */
export type Tier = 1 | 2 | 3 | 4;

export interface ProviderSpec {
  id: ProviderId;
  name: string;
  pricingUrl: string;
  /** Smallest prefix (tokens) the provider will cache. */
  minCacheTokens: number;
}

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  name: string;
  size: "flagship" | "mid" | "small";
  tier: Tier;
  /** $ per 1M uncached input tokens. */
  input: number;
  /** $ per 1M output tokens. */
  output: number;
  /** $ per 1M cached input tokens read; null = provider has no cache price for this model. */
  cacheRead: number | null;
  /** $ per 1M tokens written to cache; null = writes bill at the normal input rate. */
  cacheWrite: number | null;
  /** Fraction taken off by the provider's batch API; 0 = no batch API. */
  batchDiscount: number;
  /** One line a budget owner should know before switching to this model. */
  tradeoff: string;
}

export const PROVIDERS: Record<ProviderId, ProviderSpec> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    minCacheTokens: 1024,
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    minCacheTokens: 1024,
  },
  google: {
    id: "google",
    name: "Google Gemini",
    pricingUrl: "https://aistudio.google.com/docs/pricing",
    minCacheTokens: 4096,
  },
  mistral: {
    id: "mistral",
    name: "Mistral",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
    minCacheTokens: 1024,
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    minCacheTokens: 1024,
  },
  groq: {
    id: "groq",
    name: "Groq (open-weight)",
    pricingUrl: "https://console.groq.com/docs/models",
    minCacheTokens: 1024,
  },
};

export const PROVIDER_ORDER: ProviderId[] = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
];

/**
 * DeepSeek bills double during peak hours (35 of 168 hours a week). We assume traffic is
 * spread evenly over the week and use the time-weighted rate: off-peak x (1 + 35/168).
 */
export const DEEPSEEK_PEAK_SHARE = 35 / 168;
const ds = (offPeak: number): number => Math.round(offPeak * (1 + DEEPSEEK_PEAK_SHARE) * 1e6) / 1e6;

export const MODELS: ModelSpec[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    size: "flagship",
    tier: 1,
    input: 8,
    output: 40,
    cacheRead: 0.4,
    cacheWrite: 10,
    batchDiscount: 0.5,
    tradeoff: "Top-of-leaderboard reasoning; the most expensive OpenAI option per token.",
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    size: "mid",
    tier: 2,
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    batchDiscount: 0.5,
    tradeoff: "A quarter of Astra's price; gives up some depth on long multi-step reasoning.",
  },
  {
    id: "gpt-6.1-terra",
    provider: "openai",
    name: "GPT-6.1 Terra",
    size: "mid",
    tier: 3,
    input: 1,
    output: 5,
    cacheRead: 0.05,
    cacheWrite: 1.25,
    batchDiscount: 0.5,
    tradeoff: "Solid everyday quality; weaker than Sol on hard coding and agent loops.",
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    size: "small",
    tier: 4,
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    batchDiscount: 0.5,
    tradeoff: "Very cheap and fast; best kept to tagging, extraction and short summaries.",
  },
  // Anthropic
  {
    id: "claude-fable-5.2",
    provider: "anthropic",
    name: "Claude Fable 5.2",
    size: "flagship",
    tier: 1,
    input: 8,
    output: 40,
    cacheRead: 0.2,
    cacheWrite: 10,
    batchDiscount: 0.5,
    tradeoff: "Highest published intelligence score; slow and the priciest per task.",
  },
  {
    id: "claude-opus-5.5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    size: "flagship",
    tier: 1,
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: 5,
    batchDiscount: 0.5,
    tradeoff: "Frontier-class at half Fable's price; a step behind it on the hardest reasoning.",
  },
  {
    id: "claude-sonnet-5.5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    size: "mid",
    tier: 2,
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    batchDiscount: 0.5,
    tradeoff: "Strong all-rounder; not the pick for the longest autonomous agent runs.",
  },
  {
    id: "claude-haiku-5.5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    size: "small",
    tier: 3,
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    batchDiscount: 0.5,
    tradeoff: "Built for high-volume work; price rises 5x on prompts over 100k tokens.",
  },
  // Google
  {
    id: "gemini-4-carbon",
    provider: "google",
    name: "Gemini 4 Carbon",
    size: "flagship",
    tier: 1,
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Deliberate frontier reasoner; slower responses than Hydrogen.",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    name: "Gemini 4 Hydrogen",
    size: "mid",
    tier: 2,
    input: 1.5,
    output: 7.5,
    cacheRead: 0.075,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Fast and capable; spends fewer thinking tokens than Carbon on hard problems.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    size: "small",
    tier: 3,
    input: 0.3,
    output: 2.5,
    cacheRead: 0.03,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Fastest Gemini; output tokens cost 8x input, so long answers add up.",
  },
  // Mistral
  {
    id: "mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    size: "flagship",
    tier: 2,
    input: 0.7,
    output: 2.1,
    cacheRead: 0.07,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Open-weight flagship at a low price; below the US frontier models on benchmarks.",
  },
  {
    id: "mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    size: "mid",
    tier: 3,
    input: 0.15,
    output: 0.6,
    cacheRead: null,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Cheap general model; no cached-input price, so long shared prompts pay full rate.",
  },
  {
    id: "ministral-3-3b",
    provider: "mistral",
    name: "Ministral 3 (3B)",
    size: "small",
    tier: 4,
    input: 0.1,
    output: 0.1,
    cacheRead: null,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff: "Tiny edge model; fine for tagging, unreliable for open-ended answers.",
  },
  // DeepSeek (time-weighted peak/off-peak rates)
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    size: "flagship",
    tier: 2,
    input: ds(0.66),
    output: ds(1.98),
    cacheRead: ds(0.022),
    cacheWrite: null,
    batchDiscount: 0,
    tradeoff:
      "Strong reasoning for the price; rates double in weekday peak hours and there is no batch API.",
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    size: "small",
    tier: 3,
    input: ds(0.15),
    output: ds(0.6),
    cacheRead: ds(0.003),
    cacheWrite: null,
    batchDiscount: 0,
    tradeoff: "Very cheap with near-free cache hits; peak-hour pricing and no batch API.",
  },
  // Groq-hosted open weights
  {
    id: "groq-gpt-oss-120b",
    provider: "groq",
    name: "GPT-OSS 120B (Groq)",
    size: "flagship",
    tier: 3,
    input: 0.33,
    output: 0.71,
    cacheRead: 0.165,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff:
      "Open weights at ~500 tokens/sec; 131k context and weaker than closed mid-tier models.",
  },
  {
    id: "groq-gpt-oss-20b",
    provider: "groq",
    name: "GPT-OSS 20B (Groq)",
    size: "small",
    tier: 4,
    input: 0.17,
    output: 0.36,
    cacheRead: 0.085,
    cacheWrite: null,
    batchDiscount: 0.5,
    tradeoff:
      "Fastest option listed; small model suited to classification and short extraction only.",
  },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelSpec | undefined {
  return BY_ID.get(id);
}

export function modelsByProvider(provider: ProviderId): ModelSpec[] {
  return MODELS.filter((m) => m.provider === provider);
}

export const MODEL_IDS = MODELS.map((m) => m.id);

export const TIER_LABEL: Record<Tier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Efficient",
  4: "Light",
};

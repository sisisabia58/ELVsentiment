export const PANTAU_TRIAGE_SOURCES = ["threads", "instagram", "tiktok"];

export function isNativePantauResult(platform: string, externalId: string, webIndex?: boolean): boolean {
  return PANTAU_TRIAGE_SOURCES.includes(platform) && !webIndex && Boolean(externalId.trim()) && !externalId.startsWith("url:");
}

export type Env = Record<string, string | undefined>;

function flag(value: string | undefined): boolean {
  const normalized = value?.trim().toLocaleLowerCase("en-US");
  return normalized === "1" || normalized === "true";
}

export function cariSekarangEnabled(env: Env = process.env): boolean {
  return flag(env.CARI_SEKARANG_ENABLED);
}

export function cariMoreEnabled(env: Env = process.env): boolean {
  return cariSekarangEnabled(env) && flag(env.CARI_MORE_ENABLED);
}

export function cariMorePlatformEnabled(platform: string, env: Env = process.env): boolean {
  const platforms = env.CARI_MORE_PLATFORMS;
  return platforms === undefined || platforms.split(",").some((item) => item.trim() === platform);
}

export function cariProviderMode(env: Env = process.env): string {
  return env.CARI_PROVIDER_MODE?.trim() || "live";
}

export function cariAiProvider(env: Env = process.env): string {
  return env.CARI_AI_PROVIDER?.trim() || "demo";
}

// Summary, stance, quotes, themes, and Q&A stay off the page while the
// provider is demo, off, or unset. The worker may still store a zero-cost demo
// summary; it is shown only after a non-demo provider is selected.
export function cariAiUiEnabled(env: Env = process.env): boolean {
  const provider = cariAiProvider(env).toLocaleLowerCase("en-US");
  return provider !== "demo" && provider !== "off";
}

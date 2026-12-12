import economicSystemRaw from "../data/economicSystem.json";
import { EconomicSystemInfo } from "../types/country";

const economicSystemData = economicSystemRaw as Record<
  string,
  EconomicSystemInfo
>;

/**
 * Look up composite economic system scores (Capitalism, Socialism, Communism)
 * for a given 2-letter ISO country code.
 */
export function getEconomicSystem(
  code?: string,
): EconomicSystemInfo | undefined {
  if (!code) return undefined;
  return economicSystemData[code.toUpperCase()];
}

export function getDegreeLabel(score: number): string {
  if (score >= 75) return "Very High";
  if (score >= 55) return "High";
  if (score >= 35) return "Moderate";
  if (score >= 15) return "Low";
  return "Minimal";
}

import type { CarbonImpactArgs, CarbonReport } from '../types.js';

const DEFAULT_CO2_PER_TOKEN = 5e-7; // metric tons per token placeholder

export class CarbonClient {
  constructor(private readonly baselineKgPerToken = DEFAULT_CO2_PER_TOKEN * 1000) {}

  estimateImpact({ tokens, model }: CarbonImpactArgs): CarbonReport {
    const multiplier = model.toLowerCase().includes('70b') ? 1.4 : 1.0;
    const kgCO2 = Number((tokens * this.baselineKgPerToken * multiplier).toFixed(6));
    const equivalent = `${kgCO2.toFixed(3)} kg CO₂ ≈ ${(kgCO2 / 0.113).toFixed(3)} smartphone charges`;

    return { kgCO2, equivalent };
  }
}

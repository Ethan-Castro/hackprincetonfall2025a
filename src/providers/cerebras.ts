import { maxPagesPerRequest } from '../config.js';

export type CerebrasModelProfileId = 'fast' | 'deep';

export interface CerebrasModelProfile {
  id: CerebrasModelProfileId;
  model: string;
  description: string;
  temperature: number;
  streamingDefault: boolean;
  maxPages: number;
}

const defaultProfiles: Record<CerebrasModelProfileId, CerebrasModelProfile> = {
  fast: {
    id: 'fast',
    model: 'cerebras/llama-3.1-8b-instruct',
    description: 'Fast 8B profile optimized for interactive paging (<1s TTFB).',
    temperature: 0.4,
    streamingDefault: true,
    maxPages: Math.min(3, maxPagesPerRequest),
  },
  deep: {
    id: 'deep',
    model: 'cerebras/llama-3.1-70b-instruct',
    description: 'Deep reasoning profile with higher quality citations + synthesis.',
    temperature: 0.2,
    streamingDefault: true,
    maxPages: maxPagesPerRequest,
  },
};

export const CEREBRAS_MODEL_PROFILES = defaultProfiles;

export interface ProfileSelectionInput {
  requestedProfile?: CerebrasModelProfileId;
  requestedPages?: number;
  escalateForVerification?: boolean;
}

export function selectModelProfile(input: ProfileSelectionInput = {}): CerebrasModelProfile {
  const { requestedProfile, requestedPages, escalateForVerification } = input;

  if (requestedProfile && defaultProfiles[requestedProfile]) {
    return defaultProfiles[requestedProfile];
  }

  if (escalateForVerification || (requestedPages ?? 0) > defaultProfiles.fast.maxPages) {
    return defaultProfiles.deep;
  }

  return defaultProfiles.fast;
}

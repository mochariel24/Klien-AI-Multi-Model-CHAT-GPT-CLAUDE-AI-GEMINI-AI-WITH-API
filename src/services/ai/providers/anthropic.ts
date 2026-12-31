import { createAnthropic } from '@ai-sdk/anthropic';

export function anthropicModel(apiKey: string, modelId: string) {
  return createAnthropic({ apiKey })(modelId);
}

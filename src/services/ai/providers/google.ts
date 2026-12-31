import { createGoogleGenerativeAI } from '@ai-sdk/google';

export function googleModel(apiKey: string, modelId: string) {
  return createGoogleGenerativeAI({ apiKey })(modelId);
}

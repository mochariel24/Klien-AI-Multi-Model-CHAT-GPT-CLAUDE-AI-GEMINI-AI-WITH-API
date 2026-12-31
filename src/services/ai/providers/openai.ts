import { createOpenAI } from '@ai-sdk/openai';

export function openAIModel(apiKey: string, modelId: string) {
  return createOpenAI({ apiKey })(modelId);
}

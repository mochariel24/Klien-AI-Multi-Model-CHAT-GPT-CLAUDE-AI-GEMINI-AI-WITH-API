import { generateText, type ModelMessage } from 'ai';
import type { AIProvider, ChatMessage } from '@/types/chat';
import { readProviderKey } from '@/services/secureKeyStore';
import { safeProviderError } from '@/services/ai/errors';
import { anthropicModel } from '@/services/ai/providers/anthropic';
import { googleModel } from '@/services/ai/providers/google';
import { openAIModel } from '@/services/ai/providers/openai';

function modelFor(provider: AIProvider, apiKey: string, modelId: string) {
  if (provider === 'openai') return openAIModel(apiKey, modelId);
  if (provider === 'anthropic') return anthropicModel(apiKey, modelId);
  return googleModel(apiKey, modelId);
}

export async function generateReply(
  provider: AIProvider,
  modelId: string,
  history: ChatMessage[]
): Promise<string> {
  const apiKey = await readProviderKey(provider);
  if (!apiKey) {
    throw new Error('Kunci API ' + provider + ' belum disimpan. Buka Pengaturan untuk menambahkannya.');
  }

  const messages: ModelMessage[] = history
    .filter((message) => message.role === 'user' || message.role === 'assistant')
    .map((message) => ({
      role: message.role,
      content: message.content,
    }));

  try {
    const result = await generateText({
      model: modelFor(provider, apiKey, modelId),
      messages,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(90000),
      experimental_telemetry: { isEnabled: false },
    });
    return result.text.trim();
  } catch (error) {
    throw new Error(safeProviderError(error, apiKey));
  }
}

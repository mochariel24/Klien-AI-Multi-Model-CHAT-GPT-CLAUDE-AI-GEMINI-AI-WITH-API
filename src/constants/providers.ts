import type { AIProvider, ModelOption } from '@/types/chat';

export const PROVIDERS: { id: AIProvider; name: string; shortName: string }[] = [
  { id: 'openai', name: 'OpenAI', shortName: 'ChatGPT' },
  { id: 'anthropic', name: 'Anthropic', shortName: 'Claude' },
  { id: 'google', name: 'Google', shortName: 'Gemini' },
];

export const MODELS: Record<AIProvider, ModelOption[]> = {
  openai: [
    { id: 'gpt-5-mini', label: 'GPT-5 mini' },
    { id: 'gpt-5.6-luna', label: 'GPT-5.6 Luna' },
    { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
  ],
  anthropic: [
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5' },
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5' },
    { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  ],
  google: [
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  ],
};

export const DEFAULT_MODELS: Record<AIProvider, string> = {
  openai: 'gpt-5-mini',
  anthropic: 'claude-haiku-5-5',
  google: 'gemini-3.8-flash',
};

export function providerName(provider: AIProvider): string {
  return PROVIDERS.find((item) => item.id === provider)?.shortName ?? provider;
}

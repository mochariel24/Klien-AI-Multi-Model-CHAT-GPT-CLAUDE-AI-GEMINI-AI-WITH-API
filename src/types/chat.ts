export type AIProvider = 'openai' | 'anthropic' | 'google';
export type MessageRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  threadId: string;
  role: MessageRole;
  content: string;
  provider: AIProvider;
  model: string;
  createdAt: string;
};

export type ChatThread = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  preview: string | null;
  lastProvider: AIProvider | null;
};

export type ModelOption = {
  id: string;
  label: string;
};

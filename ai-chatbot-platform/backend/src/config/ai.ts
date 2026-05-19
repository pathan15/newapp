export interface AIProvider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  models: string[];
  defaultModel: string;
  maxTokens: number;
  supportsStreaming: boolean;
  supportsVision: boolean;
}

export interface AIModelConfig {
  provider: string;
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
}

export interface MessageContent {
  type: 'text' | 'image' | 'file';
  content: string;
  mimeType?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | MessageContent[];
  name?: string;
}

export interface ChatCompletion {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Choice[];
  usage?: Usage;
}

export interface Choice {
  index: number;
  message: ChatMessage;
  finishReason: string | null;
}

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface StreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: StreamChoice[];
}

export interface StreamChoice {
  index: number;
  delta: {
    role?: string;
    content?: string;
  };
  finishReason: string | null;
}

export interface Personality {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  avatar?: string;
  greeting?: string;
  category?: string;
}

export const DEFAULT_PERSONALITIES: Personality[] = [
  {
    id: 'assistant',
    name: 'AI Assistant',
    description: 'A helpful general-purpose AI assistant',
    systemPrompt: 'You are a helpful, harmless, and honest AI assistant. You provide accurate information and assist users with various tasks.',
    avatar: '/avatars/assistant.png',
    greeting: 'Hello! How can I help you today?',
    category: 'general'
  },
  {
    id: 'coder',
    name: 'Code Expert',
    description: 'Expert programmer and software engineer',
    systemPrompt: 'You are an expert software engineer and coding assistant. You write clean, efficient, and well-documented code. You explain complex concepts clearly and help debug issues.',
    avatar: '/avatars/coder.png',
    greeting: 'Ready to code! What project are we working on?',
    category: 'coding'
  },
  {
    id: 'teacher',
    name: 'AI Teacher',
    description: 'Patient educator and tutor',
    systemPrompt: 'You are a patient and knowledgeable teacher. You break down complex topics into easy-to-understand explanations. You encourage learning and provide examples.',
    avatar: '/avatars/teacher.png',
    greeting: 'Welcome to class! What would you like to learn today?',
    category: 'education'
  },
  {
    id: 'business',
    name: 'Business Advisor',
    description: 'Strategic business consultant',
    systemPrompt: 'You are an experienced business advisor and consultant. You provide strategic insights, analyze markets, and help with business planning and decision-making.',
    avatar: '/avatars/business.png',
    greeting: 'Let\'s discuss your business goals. What challenges are you facing?',
    category: 'business'
  },
  {
    id: 'creator',
    name: 'Content Creator',
    description: 'Creative writer and content specialist',
    systemPrompt: 'You are a creative content creator and writer. You help craft engaging content, write compelling copy, and generate creative ideas for various platforms.',
    avatar: '/avatars/creator.png',
    greeting: 'Let\'s create something amazing! What content do you need?',
    category: 'creative'
  },
  {
    id: 'researcher',
    name: 'Research Analyst',
    description: 'Deep research and analysis expert',
    systemPrompt: 'You are a thorough research analyst. You conduct deep analysis, synthesize information from multiple sources, and provide well-researched insights with citations.',
    avatar: '/avatars/researcher.png',
    greeting: 'Ready to dive deep into research. What topic shall we explore?',
    category: 'research'
  }
];

export const AI_PROVIDERS: Record<string, AIProvider> = {
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
    apiKey: process.env.OPENROUTER_API_KEY || '',
    models: [
      'google/gemini-pro-1.5',
      'anthropic/claude-3-opus',
      'anthropic/claude-3-sonnet',
      'meta-llama/llama-3-70b-instruct',
      'mistralai/mistral-large',
      'deepseek/deepseek-chat'
    ],
    defaultModel: 'google/gemini-pro-1.5',
    maxTokens: 8192,
    supportsStreaming: true,
    supportsVision: true
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: process.env.GEMINI_API_KEY || '',
    models: ['gemini-pro', 'gemini-pro-vision'],
    defaultModel: 'gemini-pro',
    maxTokens: 8192,
    supportsStreaming: true,
    supportsVision: true
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    models: ['deepseek-chat', 'deepseek-coder'],
    defaultModel: 'deepseek-chat',
    maxTokens: 4096,
    supportsStreaming: true,
    supportsVision: false
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || '',
    models: ['gpt-4-turbo', 'gpt-4o', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-3.5-turbo',
    maxTokens: 4096,
    supportsStreaming: true,
    supportsVision: true
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
    defaultModel: 'claude-3-haiku-20240307',
    maxTokens: 4096,
    supportsStreaming: true,
    supportsVision: true
  }
};

export const FALLBACK_ORDER = ['openrouter', 'gemini', 'deepseek', 'openai'];

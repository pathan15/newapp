import { AI_PROVIDERS, ChatMessage, ChatCompletion, StreamChunk, FALLBACK_ORDER } from '../config/ai';
import logger from '../config/logger';

export class AIService {
  private async makeRequest(
    providerId: string,
    messages: ChatMessage[],
    model: string,
    temperature: number = 0.7,
    maxTokens: number = 2048,
    stream: boolean = false
  ): Promise<Response> {
    const provider = AI_PROVIDERS[providerId];
    
    if (!provider || !provider.apiKey) {
      throw new Error(`Provider ${providerId} is not configured`);
    }

    let url = `${provider.baseUrl}/chat/completions`;
    let headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    let body: Record<string, unknown> = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream,
    };

    // Provider-specific configurations
    if (providerId === 'openrouter') {
      headers['Authorization'] = `Bearer ${provider.apiKey}`;
      headers['HTTP-Referer'] = 'https://ai-chatbot-platform.com';
      headers['X-Title'] = 'AI Chatbot Platform';
    } else if (providerId === 'gemini') {
      url = `${provider.baseUrl}/models/${model}:generateContent?key=${provider.apiKey}`;
      body = {
        contents: messages.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: typeof m.content === 'string' ? m.content : m.content.map(c => c.content).join('\n') }]
        })),
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
      };
    } else if (providerId === 'deepseek') {
      headers['Authorization'] = `Bearer ${provider.apiKey}`;
    } else if (providerId === 'openai') {
      headers['Authorization'] = `Bearer ${provider.apiKey}`;
    } else if (providerId === 'anthropic') {
      url = `${provider.baseUrl}/messages`;
      headers['x-api-key'] = provider.apiKey;
      headers['anthropic-version'] = '2024-01-01';
      body = {
        model,
        messages: messages.filter(m => m.role !== 'system'),
        system: messages.find(m => m.role === 'system')?.content || '',
        max_tokens: maxTokens,
        stream,
      };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`${providerId} API error: ${response.status} - ${error}`);
    }

    return response;
  }

  private parseResponse(providerId: string, data: any): { content: string; usage?: { promptTokens: number; completionTokens: number; totalTokens: number } } {
    switch (providerId) {
      case 'gemini':
        return {
          content: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
          usage: data.usageMetadata ? {
            promptTokens: data.usageMetadata.promptTokenCount,
            completionTokens: data.usageMetadata.candidatesTokenCount,
            totalTokens: data.usageMetadata.totalTokenCount
          } : undefined
        };
      case 'anthropic':
        return {
          content: data.content?.[0]?.text || '',
          usage: data.usage ? {
            promptTokens: data.usage.input_tokens,
            completionTokens: data.usage.output_tokens,
            totalTokens: data.usage.input_tokens + data.usage.output_tokens
          } : undefined
        };
      default:
        return {
          content: data.choices?.[0]?.message?.content || '',
          usage: data.usage ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens
          } : undefined
        };
    }
  }

  async chat(
    messages: ChatMessage[],
    providerId: string,
    model: string,
    temperature: number = 0.7,
    maxTokens: number = 2048
  ): Promise<{ content: string; provider: string; model: string; usage?: any }> {
    const providersToTry = [providerId, ...FALLBACK_ORDER.filter(p => p !== providerId)];
    let lastError: Error | null = null;

    for (const provider of providersToTry) {
      try {
        logger.info(`Attempting chat with provider: ${provider}`);
        const response = await this.makeRequest(provider, messages, model, temperature, maxTokens, false);
        const data = await response.json();
        const result = this.parseResponse(provider, data);
        
        logger.info(`Successfully got response from ${provider}`);
        return {
          content: result.content,
          provider,
          model,
          usage: result.usage
        };
      } catch (error) {
        lastError = error as Error;
        logger.warn(`Provider ${provider} failed:`, error);
      }
    }

    throw new Error(`All AI providers failed. Last error: ${lastError?.message}`);
  }

  async *streamChat(
    messages: ChatMessage[],
    providerId: string,
    model: string,
    temperature: number = 0.7,
    maxTokens: number = 2048
  ): AsyncGenerator<{ content: string; done: boolean; provider?: string }> {
    const providersToTry = [providerId, ...FALLBACK_ORDER.filter(p => p !== providerId)];
    let lastError: Error | null = null;

    for (const provider of providersToTry) {
      try {
        logger.info(`Starting stream with provider: ${provider}`);
        const response = await this.makeRequest(provider, messages, model, temperature, maxTokens, true);
        
        if (!response.body) {
          throw new Error('No response body');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmedLine = line.trim();
            
            if (trimmedLine.startsWith('data: ')) {
              const data = trimmedLine.slice(6);
              
              if (data === '[DONE]') {
                yield { content: '', done: true, provider };
                return;
              }

              try {
                const parsed = JSON.parse(data);
                let content = '';

                if (provider === 'anthropic') {
                  if (parsed.type === 'content_block_delta') {
                    content = parsed.delta?.text || '';
                  }
                } else if (provider === 'gemini') {
                  content = parsed.candidates?.[0]?.delta?.parts?.[0]?.text || '';
                } else {
                  content = parsed.choices?.[0]?.delta?.content || '';
                }

                if (content) {
                  yield { content, done: false, provider };
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }

        yield { content: '', done: true, provider };
        return;
      } catch (error) {
        lastError = error as Error;
        logger.warn(`Streaming provider ${provider} failed:`, error);
      }
    }

    throw new Error(`All streaming providers failed. Last error: ${lastError?.message}`);
  }

  getAvailableProviders(): Array<{ id: string; name: string; models: string[] }> {
    return Object.values(AI_PROVIDERS)
      .filter(p => p.apiKey)
      .map(p => ({
        id: p.id,
        name: p.name,
        models: p.models
      }));
  }

  getDefaultModel(providerId: string): string {
    return AI_PROVIDERS[providerId]?.defaultModel || '';
  }
}

export const aiService = new AIService();
export default aiService;

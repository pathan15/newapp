import prisma from '../config/database';
import aiService from './ai.service';
import { ChatMessage } from '../config/ai';
import logger from '../config/logger';

export interface CreateConversationInput {
  userId: string;
  title: string;
  model: string;
  personality?: string;
  tags?: string[];
}

export interface SendMessageInput {
  conversationId: string;
  userId: string;
  content: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  attachments?: Array<{ type: string; url: string; name: string }>;
}

export class ConversationService {
  async createConversation(input: CreateConversationInput) {
    const conversation = await prisma.conversation.create({
      data: {
        userId: input.userId,
        title: input.title,
        model: input.model,
        personality: input.personality,
        tags: input.tags || []
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 50
        }
      }
    });

    logger.info(`Conversation created: ${conversation.id}`);
    return conversation;
  }

  async getConversations(userId: string, options?: { limit?: number; offset?: number; archived?: boolean }) {
    const conversations = await prisma.conversation.findMany({
      where: {
        userId,
        isArchived: options?.archived ?? false
      },
      orderBy: [
        { isPinned: 'desc' },
        { updatedAt: 'desc' }
      ],
      take: options?.limit || 50,
      skip: options?.offset || 0,
      include: {
        messages: {
          select: {
            id: true,
            role: true,
            content: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' },
          take: 1
        }
      }
    });

    return conversations;
  }

  async getConversation(conversationId: string, userId: string) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          include: {
            attachments: true,
            replies: {
              select: {
                id: true,
                role: true,
                content: true,
                createdAt: true
              }
            }
          }
        }
      }
    });

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    return conversation;
  }

  async updateConversation(conversationId: string, userId: string, data: { title?: string; isPinned?: boolean; tags?: string[] }) {
    const conversation = await prisma.conversation.update({
      where: {
        id: conversationId,
        userId
      },
      data
    });

    return conversation;
  }

  async deleteConversation(conversationId: string, userId: string) {
    await prisma.conversation.delete({
      where: {
        id: conversationId,
        userId
      }
    });

    logger.info(`Conversation deleted: ${conversationId}`);
  }

  async sendMessage(input: SendMessageInput) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: input.conversationId,
        userId: input.userId
      }
    });

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Create user message
    const userMessage = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        userId: input.userId,
        role: 'USER',
        content: input.content,
        model: input.model
      },
      include: {
        attachments: {
          create: input.attachments?.map(a => ({
            type: this.getAttachmentType(a.type),
            url: a.url,
            name: a.name,
            size: 0,
            mimeType: a.type
          })) || []
        }
      }
    });

    // Get conversation history for context
    const messages = await this.getConversationHistory(input.conversationId, 20);
    
    // Add system prompt if personality is set
    if (conversation.personality) {
      const personality = await prisma.personality.findUnique({
        where: { id: conversation.personality }
      });
      
      if (personality) {
        messages.unshift({
          role: 'system' as const,
          content: personality.systemPrompt
        });
      }
    }

    // Generate AI response
    const response = await aiService.chat(
      messages,
      input.model.split(':')[0], // Extract provider from model string
      input.model.split(':')[1] || 'default',
      input.temperature || 0.7,
      input.maxTokens || 2048
    );

    // Create assistant message
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        userId: input.userId,
        role: 'ASSISTANT',
        content: response.content,
        model: response.provider,
        metadata: response.usage ? { usage: response.usage } : undefined
      }
    });

    // Update conversation title if it's the first message
    if (conversation.title === 'New Conversation') {
      await prisma.conversation.update({
        where: { id: input.conversationId },
        data: {
          title: input.content.slice(0, 50) + (input.content.length > 50 ? '...' : '')
        }
      });
    }

    // Track token usage
    if (response.usage) {
      await prisma.tokenUsage.create({
        data: {
          userId: input.userId,
          model: response.provider,
          promptTokens: response.usage.promptTokens,
          completionTokens: response.usage.completionTokens,
          totalTokens: response.usage.totalTokens
        }
      });
    }

    return {
      userMessage,
      assistantMessage,
      conversation: await prisma.conversation.findUnique({
        where: { id: input.conversationId }
      })
    };
  }

  async *streamMessage(input: SendMessageInput) {
    const conversation = await prisma.conversation.findFirst({
      where: {
        id: input.conversationId,
        userId: input.userId
      }
    });

    if (!conversation) {
      throw new Error('Conversation not found');
    }

    // Create user message
    const userMessage = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        userId: input.userId,
        role: 'USER',
        content: input.content,
        model: input.model
      }
    });

    // Get conversation history
    const messages = await this.getConversationHistory(input.conversationId, 20);
    
    // Add system prompt if personality is set
    if (conversation.personality) {
      const personality = await prisma.personality.findUnique({
        where: { id: conversation.personality }
      });
      
      if (personality) {
        messages.unshift({
          role: 'system' as const,
          content: personality.systemPrompt
        });
      }
    }

    // Create placeholder for assistant message
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId: input.conversationId,
        userId: input.userId,
        role: 'ASSISTANT',
        content: '',
        model: input.model
      }
    });

    let fullContent = '';

    // Stream AI response
    for await (const chunk of aiService.streamChat(
      messages,
      input.model.split(':')[0],
      input.model.split(':')[1] || 'default',
      input.temperature || 0.7,
      input.maxTokens || 2048
    )) {
      if (chunk.content) {
        fullContent += chunk.content;
        yield { content: chunk.content, done: chunk.done };
      }
    }

    // Update assistant message with full content
    await prisma.message.update({
      where: { id: assistantMessage.id },
      data: { content: fullContent }
    });

    // Update conversation title if needed
    if (conversation.title === 'New Conversation') {
      await prisma.conversation.update({
        where: { id: input.conversationId },
        data: {
          title: input.content.slice(0, 50) + (input.content.length > 50 ? '...' : '')
        }
      });
    }
  }

  private async getConversationHistory(conversationId: string, limit: number): Promise<ChatMessage[]> {
    const messages = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: limit,
      select: {
        role: true,
        content: true
      }
    });

    return messages.map(m => ({
      role: m.role.toLowerCase() as 'user' | 'assistant' | 'system',
      content: m.content
    }));
  }

  private getAttachmentType(type: string): 'IMAGE' | 'DOCUMENT' | 'CODE' | 'AUDIO' | 'VIDEO' {
    if (type.startsWith('image/')) return 'IMAGE';
    if (type.startsWith('audio/')) return 'AUDIO';
    if (type.startsWith('video/')) return 'VIDEO';
    if (type.includes('code') || type.endsWith('.js') || type.endsWith('.ts') || type.endsWith('.py')) return 'CODE';
    return 'DOCUMENT';
  }

  async archiveConversation(conversationId: string, userId: string) {
    return prisma.conversation.update({
      where: { id: conversationId, userId },
      data: { isArchived: true }
    });
  }

  async pinConversation(conversationId: string, userId: string, pinned: boolean) {
    return prisma.conversation.update({
      where: { id: conversationId, userId },
      data: { isPinned: pinned }
    });
  }
}

export const conversationService = new ConversationService();
export default conversationService;

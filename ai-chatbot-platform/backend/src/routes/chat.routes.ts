import { Router } from 'express';
import conversationService from '../services/conversation.service';
import aiService from '../services/ai.service';
import { authenticate, chatLimiter, AuthRequest } from '../middleware/auth';

const router = Router();

// Create conversation
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { title, model, personality, tags } = req.body;

    if (!title || !model) {
      res.status(400).json({ error: 'Title and model are required' });
      return;
    }

    const conversation = await conversationService.createConversation({
      userId: req.user!.id,
      title,
      model,
      personality,
      tags
    });

    res.status(201).json(conversation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get all conversations
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { limit, offset, archived } = req.query;
    
    const conversations = await conversationService.getConversations(req.user!.id, {
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
      archived: archived === 'true'
    });

    res.json(conversations);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get single conversation
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const conversation = await conversationService.getConversation(
      req.params.id,
      req.user!.id
    );

    res.json(conversation);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Update conversation
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { title, isPinned, tags } = req.body;
    
    const conversation = await conversationService.updateConversation(
      req.params.id,
      req.user!.id,
      { title, isPinned, tags }
    );

    res.json(conversation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete conversation
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    await conversationService.deleteConversation(req.params.id, req.user!.id);
    res.json({ message: 'Conversation deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Archive conversation
router.post('/:id/archive', authenticate, async (req: AuthRequest, res) => {
  try {
    const conversation = await conversationService.archiveConversation(
      req.params.id,
      req.user!.id
    );
    res.json(conversation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Pin conversation
router.post('/:id/pin', authenticate, async (req: AuthRequest, res) => {
  try {
    const { pinned } = req.body;
    const conversation = await conversationService.pinConversation(
      req.params.id,
      req.user!.id,
      pinned !== false
    );
    res.json(conversation);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Send message (non-streaming)
router.post('/:id/messages', authenticate, chatLimiter, async (req: AuthRequest, res) => {
  try {
    const { content, model, temperature, maxTokens, attachments } = req.body;

    if (!content || !model) {
      res.status(400).json({ error: 'Content and model are required' });
      return;
    }

    const result = await conversationService.sendMessage({
      conversationId: req.params.id,
      userId: req.user!.id,
      content,
      model,
      temperature,
      maxTokens,
      stream: false,
      attachments
    });

    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Send message (streaming)
router.post('/:id/messages/stream', authenticate, chatLimiter, async (req: AuthRequest, res) => {
  try {
    const { content, model, temperature, maxTokens, attachments } = req.body;

    if (!content || !model) {
      res.status(400).json({ error: 'Content and model are required' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const input = {
      conversationId: req.params.id,
      userId: req.user!.id,
      content,
      model,
      temperature,
      maxTokens,
      stream: true,
      attachments
    };

    for await (const chunk of conversationService.streamMessage(input)) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error: any) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

export default router;

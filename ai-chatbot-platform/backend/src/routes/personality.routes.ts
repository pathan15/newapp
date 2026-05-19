import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all personalities
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    
    const personalities = await prisma.personality.findMany({
      where: category ? { category: category as string } : {},
      orderBy: { name: 'asc' }
    });

    res.json(personalities);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get single personality
router.get('/:id', async (req, res) => {
  try {
    const personality = await prisma.personality.findUnique({
      where: { id: req.params.id }
    });

    if (!personality) {
      res.status(404).json({ error: 'Personality not found' });
      return;
    }

    res.json(personality);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Create personality (authenticated)
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { name, description, systemPrompt, avatar, greeting, category, settings } = req.body;

    if (!name || !systemPrompt) {
      res.status(400).json({ error: 'Name and system prompt are required' });
      return;
    }

    const personality = await prisma.personality.create({
      data: {
        name,
        description,
        systemPrompt,
        avatar,
        greeting,
        category,
        settings,
        isPublic: true
      }
    });

    res.status(201).json(personality);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Update personality (admin only or owner)
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { name, description, systemPrompt, avatar, greeting, category, settings, isPublic } = req.body;

    const personality = await prisma.personality.update({
      where: { id: req.params.id },
      data: {
        name,
        description,
        systemPrompt,
        avatar,
        greeting,
        category,
        settings,
        isPublic
      }
    });

    res.json(personality);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete personality
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    await prisma.personality.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Personality deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;

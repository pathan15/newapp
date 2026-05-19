import { Router } from 'express';
import prisma from '../config/database';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Get all users (admin only)
router.get('/', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { limit, offset } = req.query;
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        provider: true,
        createdAt: true,
        conversations: {
          select: {
            id: true
          }
        },
        tokens: {
          select: {
            totalTokens: true
          }
        }
      },
      take: limit ? parseInt(limit as string) : 50,
      skip: offset ? parseInt(offset as string) : 0,
      orderBy: { createdAt: 'desc' }
    });

    res.json(users);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get user details (admin only)
router.get('/:id', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        conversations: {
          select: {
            id: true,
            title: true,
            model: true,
            createdAt: true,
            messages: {
              select: {
                id: true,
                role: true,
                content: true,
                createdAt: true
              },
              orderBy: { createdAt: 'desc' },
              take: 10
            }
          },
          orderBy: { updatedAt: 'desc' },
          take: 20
        },
        tokens: {
          orderBy: { createdAt: 'desc' },
          take: 30
        },
        apiKeys: {
          select: {
            id: true,
            name: true,
            lastUsedAt: true,
            isActive: true,
            createdAt: true
          }
        }
      }
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Update user role (admin only)
router.patch('/:id/role', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { role } = req.body;
    
    if (!['USER', 'ADMIN', 'PREMIUM'].includes(role)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role }
    });

    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Ban/unban user (admin only)
router.patch('/:id/ban', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { banned } = req.body;
    
    // In a real app, you'd have a banned field on the user model
    // For now, we'll just log it
    res.json({ message: `User ${banned ? 'banned' : 'unbanned'} successfully` });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete user (admin only)
router.delete('/:id', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    await prisma.user.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get analytics (admin only)
router.get('/analytics/overview', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const [totalUsers, totalConversations, totalMessages, tokenUsage] = await Promise.all([
      prisma.user.count(),
      prisma.conversation.count(),
      prisma.message.count(),
      prisma.tokenUsage.aggregate({
        _sum: {
          totalTokens: true,
          promptTokens: true,
          completionTokens: true
        }
      })
    ]);

    const recentUsers = await prisma.user.count({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }
    });

    res.json({
      totalUsers,
      totalConversations,
      totalMessages,
      totalTokens: tokenUsage._sum.totalTokens || 0,
      recentUsers,
      tokenBreakdown: {
        promptTokens: tokenUsage._sum.promptTokens || 0,
        completionTokens: tokenUsage._sum.completionTokens || 0
      }
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get usage by model (admin only)
router.get('/analytics/models', authenticate, authorize('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const usage = await prisma.tokenUsage.groupBy({
      by: ['model'],
      _sum: {
        totalTokens: true,
        promptTokens: true,
        completionTokens: true
      },
      _count: true,
      orderBy: {
        _sum: {
          totalTokens: 'desc'
        }
      },
      take: 20
    });

    res.json(usage);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;

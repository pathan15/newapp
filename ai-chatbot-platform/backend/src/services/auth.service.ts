import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import logger from '../config/logger';

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface OAuthInput {
  provider: 'GOOGLE' | 'GITHUB';
  providerId: string;
  email: string;
  name?: string;
  avatar?: string;
}

export class AuthService {
  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email }
    });

    if (existingUser) {
      throw new Error('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        name: input.name,
        role: 'USER',
        provider: 'EMAIL',
        settings: {
          create: {}
        }
      },
      include: {
        settings: true
      }
    });

    const token = this.generateToken(user.id, user.email, user.role);

    logger.info(`New user registered: ${user.email}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role
      },
      token
    };
  }

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { settings: true }
    });

    if (!user || !user.password) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(input.password, user.password);

    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    const token = this.generateToken(user.id, user.email, user.role);

    logger.info(`User logged in: ${user.email}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role
      },
      token
    };
  }

  async oauthLogin(input: OAuthInput) {
    let user = await prisma.user.findFirst({
      where: {
        provider: input.provider,
        providerId: input.providerId
      },
      include: { settings: true }
    });

    if (!user) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: input.email }
      });

      if (existingEmail) {
        user = await prisma.user.update({
          where: { id: existingEmail.id },
          data: {
            provider: input.provider,
            providerId: input.providerId,
            avatar: input.avatar
          },
          include: { settings: true }
        });
      } else {
        user = await prisma.user.create({
          data: {
            email: input.email,
            name: input.name,
            avatar: input.avatar,
            provider: input.provider,
            providerId: input.providerId,
            role: 'USER',
            settings: {
              create: {}
            }
          },
          include: { settings: true }
        });
      }
    }

    const token = this.generateToken(user.id, user.email, user.role);

    logger.info(`OAuth login: ${user.email} via ${input.provider}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        role: user.role
      },
      token
    };
  }

  private generateToken(userId: string, email: string, role: string): string {
    return jwt.sign(
      { userId, email, role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
  }

  async validateToken(token: string) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId: string;
        email: string;
        role: string;
      };

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        include: { settings: true }
      });

      if (!user) {
        throw new Error('User not found');
      }

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          role: user.role
        },
        settings: user.settings
      };
    } catch (error) {
      throw new Error('Invalid token');
    }
  }

  async updateProfile(userId: string, data: { name?: string; avatar?: string }) {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
      include: { settings: true }
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      role: user.role
    };
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user || !user.password) {
      throw new Error('User not found');
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      throw new Error('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });

    logger.info(`Password changed for user: ${user.email}`);
  }
}

export const authService = new AuthService();
export default authService;

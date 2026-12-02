import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { getJwtSecret } from './jwt-secret.js';
import { AuthenticatedUser } from './jwt.strategy.js';
import { compare, hash } from 'bcryptjs';
import { PasswordResetMailerService } from './password-reset-mailer.service.js';

const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;
const PASSWORD_RESET_REQUEST_MESSAGE =
  'If an account exists for that email, a password reset link has been sent.';
const INVALID_PASSWORD_RESET_MESSAGE =
  'This password reset link is invalid or has expired.';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly passwordResetMailer: PasswordResetMailerService,
  ) {}

  async register(dto: RegisterDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes.');
    }
    const password = await hash(dto.password, 12);
    try {
      const user = await this.prisma.user.create({
        data: {
          name: dto.name,
          email: dto.email.toLowerCase(),
          password,
        },
        select: publicUserSelect,
      });
      return {
        accessToken: await this.issueAccessToken({
          id: user.id,
          email: user.email,
          role: user.role,
        }),
        user,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user?.password || !(await compare(dto.password, user.password))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }

    const authenticatedUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    return {
      accessToken: await this.issueAccessToken(authenticatedUser),
      user: authenticatedUser,
    };
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    const now = new Date();
    await this.prisma.passwordResetToken.deleteMany({
      where: { expiresAt: { lte: now } },
    });

    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      select: { id: true, email: true },
    });
    if (!user) {
      return { message: PASSWORD_RESET_REQUEST_MESSAGE };
    }

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TTL_MS);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });
      await transaction.passwordResetToken.create({
        data: { userId: user.id, tokenHash, expiresAt },
      });
    });

    try {
      await this.passwordResetMailer.sendPasswordResetEmail(user.email, token);
    } catch (error) {
      await this.prisma.passwordResetToken.deleteMany({
        where: { tokenHash },
      });
      this.logger.error(
        'Unable to send a password reset email.',
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { message: PASSWORD_RESET_REQUEST_MESSAGE };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes.');
    }

    const tokenHash = createHash('sha256').update(dto.token).digest('hex');
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        usedAt: true,
      },
    });
    const now = new Date();

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= now) {
      throw new BadRequestException(INVALID_PASSWORD_RESET_MESSAGE);
    }

    const password = await hash(dto.password, 12);
    await this.prisma.$transaction(async (transaction) => {
      const claim = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          tokenHash,
          userId: resetToken.userId,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (claim.count !== 1) {
        throw new BadRequestException(INVALID_PASSWORD_RESET_MESSAGE);
      }

      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { password },
      });
      await transaction.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId, id: { not: resetToken.id } },
      });
    });

    return { message: 'Your password has been reset. You can now sign in.' };
  }

  private readonly logger = new Logger(AuthService.name);

  private issueAccessToken(user: AuthenticatedUser): Promise<string> {
    return this.jwtService.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { secret: getJwtSecret(), expiresIn: '1h' },
    );
  }
}

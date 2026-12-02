import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { compare } from 'bcryptjs';
import { createHash } from 'node:crypto';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { PasswordResetMailerService } from './password-reset-mailer.service.js';

describe('AuthService', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', 'unit-test-secret-with-at-least-32-chars');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('hashes passwords before saving and omits them from the response', async () => {
    const create = vi.fn(
      async ({
        data,
      }: {
        data: { name: string; email: string; password: string };
      }) => ({
        id: 'user-1',
        name: data.name,
        email: data.email,
        role: Role.PATRON,
        createdAt: new Date(),
      }),
    );
    const signAsync = vi.fn().mockResolvedValue('signed-token');
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: { user: { create } },
        },
        {
          provide: JwtService,
          useValue: { signAsync },
        },
        {
          provide: PasswordResetMailerService,
          useValue: { sendPasswordResetEmail: vi.fn() },
        },
      ],
    }).compile();
    const service = module.get(AuthService);

    const result = await service.register({
      name: 'Reader',
      email: 'READER@example.com',
      password: 'a-secure-password',
    });
    const savedPassword = create.mock.calls[0]?.[0].data.password;

    expect(savedPassword).not.toBe('a-secure-password');
    expect(await compare('a-secure-password', savedPassword ?? '')).toBe(true);
    expect(result.user).not.toHaveProperty('password');
    expect(result.accessToken).toBe('signed-token');
    expect(signAsync).toHaveBeenCalledOnce();
    expect(create.mock.calls[0]?.[0].data.email).toBe('reader@example.com');
    expect(create.mock.calls[0]?.[0].select).not.toHaveProperty('password');
    await module.close();
  }, 15_000);

  it('stores only a token hash and returns the same response for an existing account', async () => {
    const user = { id: 'user-1', email: 'reader@example.com' };
    const userFind = vi.fn().mockResolvedValue(user);
    const createToken = vi.fn(
      async ({
        data,
      }: {
        data: { userId: string; tokenHash: string; expiresAt: Date };
      }) => ({ id: 'reset-1', ...data, usedAt: null, createdAt: new Date() }),
    );
    const transaction = {
      passwordResetToken: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        create: createToken,
      },
    };
    const prisma = {
      user: { findUnique: userFind },
      passwordResetToken: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const sendPasswordResetEmail = vi.fn().mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: { signAsync: vi.fn() } },
        {
          provide: PasswordResetMailerService,
          useValue: { sendPasswordResetEmail },
        },
      ],
    }).compile();
    const service = module.get(AuthService);

    const result = await service.requestPasswordReset({
      email: 'READER@example.com',
    });
    const emailedToken = sendPasswordResetEmail.mock.calls[0]?.[1];
    const storedTokenHash = createToken.mock.calls[0]?.[0].data.tokenHash;

    expect(result.message).toBe(
      'If an account exists for that email, a password reset link has been sent.',
    );
    expect(userFind).toHaveBeenCalledWith({
      where: { email: 'reader@example.com' },
      select: { id: true, email: true },
    });
    expect(emailedToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(storedTokenHash).toBe(
      createHash('sha256')
        .update(emailedToken ?? '')
        .digest('hex'),
    );
    expect(storedTokenHash).not.toBe(emailedToken);
    expect(
      createToken.mock.calls[0]?.[0].data.expiresAt.getTime(),
    ).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
    await module.close();
  });

  it('returns the same reset response when the email is not registered', async () => {
    const sendPasswordResetEmail = vi.fn();
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            user: { findUnique: vi.fn().mockResolvedValue(null) },
            passwordResetToken: {
              deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
            },
          },
        },
        { provide: JwtService, useValue: { signAsync: vi.fn() } },
        {
          provide: PasswordResetMailerService,
          useValue: { sendPasswordResetEmail },
        },
      ],
    }).compile();
    const service = module.get(AuthService);

    const result = await service.requestPasswordReset({
      email: 'unknown@example.com',
    });

    expect(result.message).toBe(
      'If an account exists for that email, a password reset link has been sent.',
    );
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
    await module.close();
  });

  it('hashes the replacement password and atomically consumes a valid token', async () => {
    const rawToken = 'a'.repeat(43);
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const updatePassword = vi.fn().mockResolvedValue({});
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const transaction = {
      passwordResetToken: {
        updateMany,
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      user: { update: updatePassword },
    };
    const prisma = {
      passwordResetToken: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'reset-1',
          userId: 'user-1',
          expiresAt: new Date(Date.now() + 60_000),
          usedAt: null,
        }),
      },
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    };
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: { signAsync: vi.fn() } },
        {
          provide: PasswordResetMailerService,
          useValue: { sendPasswordResetEmail: vi.fn() },
        },
      ],
    }).compile();
    const service = module.get(AuthService);

    const result = await service.resetPassword({
      token: rawToken,
      password: 'a-new-secure-password',
    });
    const savedPassword = updatePassword.mock.calls[0]?.[0].data.password;

    expect(result.message).toBe(
      'Your password has been reset. You can now sign in.',
    );
    expect(prisma.passwordResetToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: 'reset-1',
        tokenHash,
        userId: 'user-1',
        usedAt: null,
        expiresAt: expect.objectContaining({ gt: expect.any(Date) }),
      },
      data: { usedAt: expect.any(Date) },
    });
    expect(savedPassword).not.toBe('a-new-secure-password');
    expect(await compare('a-new-secure-password', savedPassword ?? '')).toBe(
      true,
    );
    await module.close();
  }, 15_000);

  it('rejects expired reset tokens before changing the password', async () => {
    const resetTokenFind = vi.fn().mockResolvedValue({
      id: 'expired-reset',
      userId: 'user-1',
      expiresAt: new Date(Date.now() - 1000),
      usedAt: null,
    });
    const transaction = vi.fn();
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: {
            passwordResetToken: { findUnique: resetTokenFind },
            $transaction: transaction,
          },
        },
        { provide: JwtService, useValue: { signAsync: vi.fn() } },
        {
          provide: PasswordResetMailerService,
          useValue: { sendPasswordResetEmail: vi.fn() },
        },
      ],
    }).compile();
    const service = module.get(AuthService);

    await expect(
      service.resetPassword({
        token: 'a'.repeat(43),
        password: 'a-new-secure-password',
      }),
    ).rejects.toThrow('This password reset link is invalid or has expired.');
    expect(transaction).not.toHaveBeenCalled();
    await module.close();
  });
});

import { PasswordResetMailerService } from './password-reset-mailer.service.js';

const smtp = vi.hoisted(() => ({
  createTransport: vi.fn(),
}));

vi.mock('nodemailer', () => ({
  default: { createTransport: smtp.createTransport },
}));

describe('PasswordResetMailerService', () => {
  const sendMail = vi.fn();

  beforeEach(() => {
    vi.stubEnv('SMTP_HOST', 'smtp.example.test');
    vi.stubEnv('SMTP_PORT', '587');
    vi.stubEnv('SMTP_SECURE', 'false');
    vi.stubEnv('SMTP_FROM', 'Lobun Library <no-reply@example.test>');
    vi.stubEnv('SMTP_USER', 'smtp-user');
    vi.stubEnv('SMTP_PASSWORD', 'smtp-password');
    vi.stubEnv('CLIENT_URL', 'https://library.example.test');
    sendMail.mockReset().mockResolvedValue({});
    smtp.createTransport.mockReset().mockReturnValue({ sendMail });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sends a reset link with the token in the URL fragment', async () => {
    const service = new PasswordResetMailerService();

    await service.sendPasswordResetEmail(
      'reader@example.test',
      'opaque-reset-token',
    );

    expect(smtp.createTransport).toHaveBeenCalledWith({
      host: 'smtp.example.test',
      port: 587,
      secure: false,
      auth: { user: 'smtp-user', pass: 'smtp-password' },
    });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'Lobun Library <no-reply@example.test>',
        to: 'reader@example.test',
        text: expect.stringContaining(
          'https://library.example.test/reset-password#token=opaque-reset-token',
        ),
        html: expect.stringContaining(
          'href="https://library.example.test/reset-password#token=opaque-reset-token"',
        ),
      }),
    );
  });

  it('rejects insecure client URLs in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('CLIENT_URL', 'http://library.example.test');
    const service = new PasswordResetMailerService();

    await expect(
      service.sendPasswordResetEmail(
        'reader@example.test',
        'opaque-reset-token',
      ),
    ).rejects.toThrow('CLIENT_URL must use HTTPS in production.');
    expect(smtp.createTransport).not.toHaveBeenCalled();
  });
});

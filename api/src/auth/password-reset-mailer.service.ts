import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';

@Injectable()
export class PasswordResetMailerService {
  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const host = process.env.SMTP_HOST;
    const from = process.env.SMTP_FROM;
    if (!host || !from) {
      throw new Error('SMTP_HOST and SMTP_FROM must be configured.');
    }

    const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
    if (!Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new Error('SMTP_PORT must be an integer between 1 and 65535.');
    }

    const secureValue = process.env.SMTP_SECURE?.toLowerCase();
    if (secureValue && !['true', 'false'].includes(secureValue)) {
      throw new Error('SMTP_SECURE must be true or false.');
    }

    const username = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    if (Boolean(username) !== Boolean(password)) {
      throw new Error(
        'Configure both SMTP_USER and SMTP_PASSWORD, or neither.',
      );
    }

    const clientUrl =
      process.env.CLIENT_URL ??
      (process.env.NODE_ENV === 'production'
        ? undefined
        : 'http://localhost:5173');
    if (!clientUrl) {
      throw new Error('CLIENT_URL must be configured in production.');
    }

    const frontend = new URL(clientUrl);
    if (
      process.env.NODE_ENV === 'production' &&
      frontend.protocol !== 'https:'
    ) {
      throw new Error('CLIENT_URL must use HTTPS in production.');
    }

    const resetUrl = new URL('/reset-password', frontend);
    resetUrl.hash = new URLSearchParams({ token }).toString();
    const link = resetUrl.toString();
    const htmlLink = link.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: secureValue ? secureValue === 'true' : port === 465,
      ...(username &&
        password && {
          auth: { user: username, pass: password },
        }),
    });

    await transporter.sendMail({
      from,
      to: email,
      subject: 'Reset your Lobun Library password',
      text: `Use this link to reset your password. It expires in 15 minutes:\n\n${link}\n\nIf you did not request a password reset, you can ignore this email.`,
      html: `<p>Use this link to reset your Lobun Library password. It expires in 15 minutes.</p><p><a href="${htmlLink}">Reset your password</a></p><p>If you did not request a password reset, you can ignore this email.</p>`,
    });
  }
}

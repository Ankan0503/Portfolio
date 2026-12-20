import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Resend } from 'resend';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DEFAULT_TO_EMAIL = 'ankangiri05@gmail.com';
const DEFAULT_FROM_EMAIL = 'onboarding@resend.dev';

const EMAIL_RE = /^[^\s@<>(),;:"[\]]+@[^\s@<>(),;:"[\]]+\.[^\s@<>(),;:"[\]]+$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const rateBuckets = new Map<string, number[]>();

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripHeaderBreaks(value: string): string {
  return value.replaceAll(/[\r\n]+/g, ' ').trim();
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;

  if (rateBuckets.size > 500) {
    for (const [key, stamps] of rateBuckets.entries()) {
      const kept = stamps.filter((t) => t > cutoff);
      if (kept.length === 0) rateBuckets.delete(key);
      else rateBuckets.set(key, kept);
    }
  }

  const recent = (rateBuckets.get(clientKey) ?? []).filter((t) => t > cutoff);
  if (recent.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(clientKey, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(clientKey, recent);
  return true;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  return (first || req.ip || 'unknown').trim();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/contact', async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Quietly absorb automated honeypot submissions
    const honeypot = typeof body.website === 'string' ? body.website.trim() : '';
    if (honeypot.length > 0) {
      res.status(200).json({ ok: true });
      return;
    }

    const clientKey = getClientKey(req);
    if (!checkRateLimit(clientKey)) {
      res.status(429).json({
        error: 'Too many notes sent recently. Please try again in a few minutes or use Gmail.',
      });
      return;
    }

    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';

    if (rawName.length > 80) {
      res.status(400).json({ error: 'Name must be 80 characters or fewer.' });
      return;
    }
    if (!rawEmail || rawEmail.length > 120 || !EMAIL_RE.test(rawEmail)) {
      res.status(400).json({ error: 'Please enter a valid reply email address.' });
      return;
    }
    if (rawMessage.length < 2 || rawMessage.length > 2000) {
      res.status(400).json({ error: 'Please write a short message before sending.' });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'Direct email delivery is not configured yet. Please use Open in Gmail for now.',
        code: 'NOT_CONFIGURED',
      });
      return;
    }

    const toEmail = process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_TO_EMAIL;
    const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
    const senderName = stripHeaderBreaks(rawName) || 'Portfolio Visitor';
    const subject = `Portfolio note from ${senderName}`;

    const textBody = [
      `New note from your portfolio contact envelope`,
      ``,
      `From: ${senderName}`,
      `Reply email: ${rawEmail}`,
      ``,
      rawMessage,
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Georgia, serif; background: #faf5ec; color: #191512; padding: 28px; border: 1px solid #dfd3be; border-radius: 8px; max-width: 560px;">
        <p style="font-family: monospace; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #7e684e; margin: 0 0 12px;">
          Portfolio Dispatch Note
        </p>
        <p style="font-size: 16px; line-height: 1.65; white-space: pre-wrap; margin: 0 0 22px;">${escapeHtml(rawMessage)}</p>
        <hr style="border: 0; border-top: 1px solid #dfd3be; margin: 0 0 14px;" />
        <p style="font-family: sans-serif; font-size: 13px; color: #473c30; margin: 0;">
          <strong>${escapeHtml(senderName)}</strong> &middot; ${escapeHtml(rawEmail)}
        </p>
      </div>
    `.trim();

    try {
      const resend = new Resend(apiKey);
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: toEmail,
        replyTo: rawEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });

      if (error) {
        console.error('Resend API error:', error.name || 'unknown');
        res.status(502).json({
          error: 'Could not deliver the note right now. Please try Open in Gmail instead.',
        });
        return;
      }

      res.status(200).json({ ok: true, id: data?.id ?? null });
    } catch (err) {
      console.error('Contact send failed:', err instanceof Error ? err.name : 'unknown');
      res.status(502).json({
        error: 'Could not deliver the note right now. Please try Open in Gmail instead.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(indexHtml);
      });
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});

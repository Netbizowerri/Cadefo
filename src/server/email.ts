import { db } from '../db/index.ts';
import { emailOutbox } from '../db/schema.ts';

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  templateKey: string;
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<void> {
  const resendKey = process.env['RESEND_API_KEY'];
  const emailFrom = process.env['EMAIL_FROM'] || 'CADEFO <no-reply@cadefo.org>';
  let status: 'sent' | 'logged' = 'logged';

  if (resendKey && resendKey.trim().length > 0) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
        }),
      });
      if (response.ok) {
        status = 'sent';
      } else {
        console.warn('Resend email delivery failed, recording in outbox:', await response.text());
      }
    } catch (error) {
      console.warn('Resend request error, recording in outbox:', error);
    }
  }

  try {
    await db.insert(emailOutbox).values({
      toEmail: input.to,
      subject: input.subject,
      bodyPreview: input.text.slice(0, 600),
      templateKey: input.templateKey,
      status,
    });
  } catch (error) {
    console.error('Failed to record email outbox row:', error);
  }
}

// server/src/services/smsService.ts
import twilio from 'twilio';
import dotenv from 'dotenv';

dotenv.config();

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

let client: twilio.Twilio | null = null;

function getClient(): twilio.Twilio {
  if (!client) {
    if (!accountSid || !authToken) {
      throw new Error(
        'Twilio credentials not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env'
      );
    }
    client = twilio(accountSid, authToken);
  }
  return client;
}

/**
 * Send an SMS reminder to a phone number.
 * Returns the Twilio message SID or null if SMS is not configured.
 */
export async function sendSms(to: string, body: string): Promise<string | null> {
  if (!accountSid || !authToken || !fromNumber) {
    console.warn('[SMS] Twilio not configured — skipping SMS to', to);
    console.info('[SMS] Would have sent:', body);
    return null;
  }
  try {
    const message = await getClient().messages.create({
      to,
      from: fromNumber,
      body,
    });
    console.info('[SMS] Sent to', to, '— SID:', message.sid);
    return message.sid;
  } catch (err) {
    console.error('[SMS] Failed to send to', to, err);
    return null;
  }
}

/**
 * Send a contribution reminder SMS.
 */
export async function sendContributionReminder(
  to: string,
  memberName: string,
  circleName: string,
  amount: number,
  dueDate: Date
): Promise<string | null> {
  const formattedDate = dueDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const body =
    `Hi ${memberName}! Your ${circleName} circle contribution of $${amount} is due on ${formattedDate}. ` +
    `Log into CircleTrust or reply PAID to confirm when you've transferred the funds.`;
  return sendSms(to, body);
}

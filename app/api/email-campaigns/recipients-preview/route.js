import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/lib/adminAuth';
import { buildRecipientList } from '@/server/lib/campaignRecipients';

export async function POST(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const body = await request.json();
  const { audienceType, workshopNames = [], filters = {} } = body;

  const recipients = await buildRecipientList({ audienceType, workshopNames, filters });

  const validEmails   = recipients.filter(r => r.email.includes('@'));
  const invalidEmails = recipients.filter(r => !r.email.includes('@'));

  return NextResponse.json({
    total:   recipients.length,
    valid:   validEmails.length,
    invalid: invalidEmails.length,
  });
}

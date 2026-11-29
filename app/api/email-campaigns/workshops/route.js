import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/lib/adminAuth';
import { getDistinctWorkshops } from '@/server/lib/campaignRecipients';

export async function GET(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const workshops = await getDistinctWorkshops();
  return NextResponse.json({ workshops });
}

import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';

export async function GET(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id     = parseInt(params.id);
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const page   = parseInt(searchParams.get('page')  || '1');
  const limit  = parseInt(searchParams.get('limit') || '50');

  const where = { campaignId: id };
  if (status) where.status = status;

  const [recipients, total] = await Promise.all([
    prisma.emailCampaignRecipient.findMany({
      where,
      orderBy: { id: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.emailCampaignRecipient.count({ where }),
  ]);

  return NextResponse.json({ recipients, total, page, limit });
}
import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';

export async function GET(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const [totals, recent] = await Promise.all([
    prisma.emailCampaign.aggregate({
      _count: { id: true },
      _sum:   { sentCount: true, failedCount: true, totalRecipients: true },
    }),
    prisma.emailCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true, name: true, status: true,
        sentCount: true, failedCount: true,
        totalRecipients: true, createdAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    totalCampaigns:  totals._count.id           || 0,
    totalRecipients: totals._sum.totalRecipients || 0,
    totalSent:       totals._sum.sentCount       || 0,
    totalFailed:     totals._sum.failedCount     || 0,
    senderEmail:     process.env.EMAIL_USER      || '',
    recentCampaigns: recent,
  });
}

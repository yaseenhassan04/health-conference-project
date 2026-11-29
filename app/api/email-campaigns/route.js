import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';

export async function GET(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const page   = parseInt(searchParams.get('page')  || '1');
  const limit  = parseInt(searchParams.get('limit') || '20');
  const search = searchParams.get('search') || '';

  const where = {};
  if (status) where.status = status;
  if (search) where.subject = { contains: search };

  const [campaigns, total] = await Promise.all([
    prisma.emailCampaign.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { _count: { select: { recipients: true } } },
    }),
    prisma.emailCampaign.count({ where }),
  ]);

  return NextResponse.json({ campaigns, total, page, limit });
}

export async function POST(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const body = await request.json();
  const { name, subject, senderName, replyTo, htmlBody, audienceType, workshopIds, filters } = body;

  if (!subject || !htmlBody || !audienceType) {
    return NextResponse.json({ error: 'الموضوع والمحتوى ونوع الجمهور مطلوبون' }, { status: 400 });
  }

  const campaign = await prisma.emailCampaign.create({
    data: {
      name: name || subject,
      subject,
      senderName: senderName || 'المؤتمر الثاني عشر للأمراض الباطنة',
      replyTo: replyTo || '',
      htmlBody,
      audienceType,
      workshopIds: Array.isArray(workshopIds) ? workshopIds.join(',') : (workshopIds || ''),
      filters: filters ? JSON.stringify(filters) : '',
      status: 'DRAFT',
    },
  });

  return NextResponse.json({ campaign }, { status: 201 });
}

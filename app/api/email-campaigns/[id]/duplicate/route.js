import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';

export async function POST(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const original = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!original) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const copy = await prisma.emailCampaign.create({
    data: {
      name:         `(نسخة) ${original.name}`,
      subject:      original.subject,
      senderName:   original.senderName,
      replyTo:      original.replyTo,
      htmlBody:     original.htmlBody,
      audienceType: original.audienceType,
      workshopIds:  original.workshopIds,
      filters:      original.filters,
      status:       'DRAFT',
    },
  });

  return NextResponse.json({ campaign: copy }, { status: 201 });
}
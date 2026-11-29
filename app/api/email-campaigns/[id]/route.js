import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';

export async function GET(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const campaign = await prisma.emailCampaign.findUnique({
    where: { id },
    include: {
      attachments: true,
      _count: { select: { recipients: true } },
    },
  });

  if (!campaign) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
  return NextResponse.json({ campaign });
}

export async function PATCH(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const body = await request.json();

  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (campaign.status !== 'DRAFT')
    return NextResponse.json({ error: 'يمكن تعديل الحملات بحالة DRAFT فقط' }, { status: 400 });

  const updated = await prisma.emailCampaign.update({
    where: { id },
    data: {
      name:         body.name         ?? campaign.name,
      subject:      body.subject      ?? campaign.subject,
      senderName:   body.senderName   ?? campaign.senderName,
      replyTo:      body.replyTo      ?? campaign.replyTo,
      htmlBody:     body.htmlBody     ?? campaign.htmlBody,
      audienceType: body.audienceType ?? campaign.audienceType,
      workshopIds:  body.workshopIds  ? body.workshopIds.join(',') : campaign.workshopIds,
      filters:      body.filters      ? JSON.stringify(body.filters) : campaign.filters,
    },
  });

  return NextResponse.json({ campaign: updated });
}

export async function DELETE(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (campaign.status === 'SENDING')
    return NextResponse.json({ error: 'لا يمكن حذف حملة جارية' }, { status: 400 });

  await prisma.emailCampaign.delete({ where: { id } });
  return NextResponse.json({ message: 'Deleted' });
}
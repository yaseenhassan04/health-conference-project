import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';
import { buildRecipientList } from '@/server/lib/campaignRecipients';
import { launchCampaign } from '@/server/services/emailCampaign.service';

export async function POST(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });

  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (['SENDING', 'COMPLETED'].includes(campaign.status))
    return NextResponse.json({ error: 'الحملة أُرسلت أو جارية الإرسال' }, { status: 409 });

  const workshopNames = campaign.workshopIds ? campaign.workshopIds.split(',').filter(Boolean) : [];
  const filters = campaign.filters ? JSON.parse(campaign.filters) : {};

  const recipients = await buildRecipientList({
    audienceType: campaign.audienceType,
    workshopNames,
    filters,
  });

  if (recipients.length === 0)
    return NextResponse.json({ error: 'لا يوجد مستلمون مطابقون' }, { status: 400 });

  // حذف المستلمين القدامى (في حالة إعادة الإرسال)
  await prisma.emailCampaignRecipient.deleteMany({ where: { campaignId: id } });

  // إضافة المستلمين الجدد
  await prisma.emailCampaignRecipient.createMany({
    data: recipients.map(r => ({ campaignId: id, ...r })),
  });

  await prisma.emailCampaign.update({
    where: { id },
    data: { totalRecipients: recipients.length, pendingCount: recipients.length, status: 'PENDING' },
  });

  // إطلاق الحملة في الخلفية
  launchCampaign(id).catch(console.error);

  return NextResponse.json({ message: 'تم إطلاق الحملة', totalRecipients: recipients.length });
}
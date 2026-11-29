import { NextResponse } from 'next/server';
import prisma from '@/server/db/prisma';
import { requireAdmin } from '@/server/lib/adminAuth';
import { launchCampaign } from '@/server/services/emailCampaign.service';

export async function POST(request, { params }) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const id = parseInt(params.id);
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });

  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (campaign.status === 'SENDING')
    return NextResponse.json({ error: 'الحملة جارية الإرسال' }, { status: 400 });

  // إعادة تعيين الفاشلين فقط — لا تمس SENT
  await prisma.emailCampaignRecipient.updateMany({
    where: { campaignId: id, status: 'FAILED' },
    data: { status: 'PENDING', errorMsg: '', sentAt: null },
  });

  const pendingCount = await prisma.emailCampaignRecipient.count({
    where: { campaignId: id, status: 'PENDING' },
  });

  if (pendingCount === 0)
    return NextResponse.json({ error: 'لا يوجد مستلمون فاشلون لإعادة الإرسال' }, { status: 400 });

  await prisma.emailCampaign.update({
    where: { id },
    data: { status: 'PENDING', pendingCount, failedCount: 0 },
  });

  launchCampaign(id).catch(console.error);

  return NextResponse.json({ message: 'تمت إعادة الإرسال', pendingCount });
}
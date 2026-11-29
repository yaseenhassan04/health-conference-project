import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/lib/adminAuth';
import prisma from '@/server/db/prisma';
import { writeFile } from 'fs/promises';
import { randomUUID } from 'crypto';
import path from 'path';

const ALLOWED_MIME = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg', 'image/png',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const MAX_SIZE = parseInt(process.env.CAMPAIGN_MAX_ATTACHMENT_BYTES || '10485760');

export async function POST(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const formData = await request.formData();
  const file = formData.get('file');
  const campaignId = formData.get('campaignId');

  if (!file) return NextResponse.json({ error: 'لم يتم رفع ملف' }, { status: 400 });

  if (!ALLOWED_MIME.includes(file.type))
    return NextResponse.json({ error: 'نوع الملف غير مسموح به' }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.length > MAX_SIZE)
    return NextResponse.json({ error: 'حجم الملف يتجاوز الحد المسموح (10 MB)' }, { status: 400 });

  const ext = path.extname(file.name) || '';
  const storedName = `${randomUUID()}${ext}`;
  const uploadDir = process.env.CAMPAIGN_ATTACHMENTS_DIR || './uploads/campaign-attachments';

  await writeFile(path.join(uploadDir, storedName), buffer);

  const attachment = await prisma.emailCampaignAttachment.create({
    data: {
      campaignId: campaignId ? parseInt(campaignId) : 0,
      filename:   file.name,
      storedName,
      mimeType:   file.type,
      sizeBytes:  buffer.length,
    },
  });

  return NextResponse.json({ attachment }, { status: 201 });
}

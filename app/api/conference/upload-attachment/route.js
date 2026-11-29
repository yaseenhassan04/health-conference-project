import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { randomUUID } from 'crypto';

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get('file');

  if (!file || file.type !== 'application/pdf')
    return NextResponse.json({ error: 'PDF فقط' }, { status: 400 });

  if (file.size > 10 * 1024 * 1024)
    return NextResponse.json({ error: 'الملف كبير جداً' }, { status: 400 });

  const storedName = `campaign-attachments/${randomUUID()}.pdf`;

  const { url } = await put(storedName, file, { access: 'public' });

  // نرجع storedName و url — الكود في page.jsx يستخدم storedName
  return NextResponse.json({ storedName, filename: file.name, url });
}
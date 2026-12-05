// app/api/gallery/upload-url/route.js
// يولّد رابط رفع مباشر من المتصفح لـ Vercel Blob (بدون حد الـ 4.5MB)
import { NextResponse } from 'next/server';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';

function isAdmin(req) {
  const expected = process.env.ADMIN_TOKEN;
  const got = req.headers.get('x-admin-token') || '';
  if (!expected || !got) return false;
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ error: 'غير مصرّح' }, { status: 401 });
  }

  try {
    const { filename, contentType } = await request.json();
    if (!filename || !contentType) {
      return NextResponse.json({ error: 'filename و contentType مطلوبان' }, { status: 400 });
    }

    const isVideo = contentType.startsWith('video/');
    const folder  = isVideo ? 'gallery/videos' : 'gallery/images';
    const safeName = filename.replace(/\s+/g, '_').replace(/^.*[/\\]/, '');
    const pathname = `${folder}/${Date.now()}-${safeName}`;

    // نولّد رابط رفع مؤقت مباشر لـ Vercel Blob
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) throw new Error('BLOB_READ_WRITE_TOKEN غير موجود');

    const blobApiUrl = `https://blob.vercel-storage.com/${pathname}`;
    
    // نرجع البيانات اللازمة للرفع المباشر من المتصفح
    return NextResponse.json({
      uploadUrl: blobApiUrl,
      token,       // الـ client يستخدمه في header Authorization
      pathname,
      isVideo,
    });
  } catch (err) {
    console.error('❌ upload-url error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
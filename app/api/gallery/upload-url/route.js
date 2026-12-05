// app/api/gallery/upload-url/route.js
// يعطي client token مؤقت للرفع المباشر لـ Vercel Blob
import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import crypto from 'crypto';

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

  const body = await request.json();

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        // السماح فقط للصور والفيديوهات
        const allowed = ['image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
                         'video/mp4','video/webm','video/quicktime','video/x-m4v'];
        return {
          allowedContentTypes: allowed,
          maximumSizeInBytes: 500 * 1024 * 1024, // 500MB
          tokenPayload: JSON.stringify({ uploadedAt: new Date().toISOString() }),
        };
      },
      onUploadCompleted: async ({ blob }) => {
        console.log('✅ رُفع مباشرة:', blob.url);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
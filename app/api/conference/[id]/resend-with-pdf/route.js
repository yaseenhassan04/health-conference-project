import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendConferenceStatusEmail } from '@/server/services/sendEmail.service';

export async function POST(req, { params }) {
  try {
    const { id: rawId } = await params;
    const id = parseInt(rawId);

    if (Number.isNaN(id)) {
      return NextResponse.json({ error: 'رقم الطلب غير صالح' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const { pdfUrl, force = false } = body;

    const registration = await prisma.conferenceRegistration.findUnique({ where: { id } });
    if (!registration) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });
    }

    // إذا تم الإرسال مسبقاً ولم يُطلب الإجبار (force)، لا ترسل مرة أخرى
    if (registration.emailSent && !force) {
      return NextResponse.json({
        success: true,
        skipped: true,
        message: 'تم إرسال البريد لهذا الطلب مسبقاً',
      });
    }

    const finalPdfUrl = pdfUrl || registration.pdfUrl;
    const attachments = finalPdfUrl
      ? [
          {
            filename: 'الدعوة الرسمية والبرنامج العلمي - المؤتمر الثاني عشر.pdf',
            path: finalPdfUrl,
          },
        ]
      : [];

    await sendConferenceStatusEmail({
      to: registration.email,
      fullName: registration.fullName,
      regNumber: registration.regNumber,
      decision: registration.status,
      adminNote: registration.adminNote || '',
      attachments,
    });

    await prisma.conferenceRegistration.update({
      where: { id },
      data: {
        emailSent: true,
        emailSentAt: new Date(),
        pdfUrl: finalPdfUrl,
      },
    });

    return NextResponse.json({ success: true, skipped: false });
  } catch (error) {
    console.error('Resend error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
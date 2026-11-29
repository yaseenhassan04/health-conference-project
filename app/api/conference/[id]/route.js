import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendConferenceStatusEmail } from '@/server/services/sendEmail.service';

export async function POST(req, { params }) {
  try {
    const { id: rawId } = await params;
    const id = parseInt(rawId);

    const { decision, adminNote, reviewedBy, pdfAttachment } = await req.json();

    if (!['APPROVED', 'REJECTED'].includes(decision))
      return NextResponse.json({ error: 'قرار غير صالح' }, { status: 400 });

    const registration = await prisma.conferenceRegistration.findUnique({ where: { id } });
    if (!registration)
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 });

    let attachments = [];
    if (decision === 'APPROVED' && pdfAttachment) {
      attachments = [{
        filename: 'الدعوة الرسمية والبرنامج العلمي - المؤتمر الثاني عشر.pdf',
        path: pdfAttachment,
      }];
    }

    let emailSent = false;
    let emailError = null;
    try {
      await sendConferenceStatusEmail({
        to: registration.email,
        fullName: registration.fullName,
        regNumber: registration.regNumber,
        decision,
        adminNote: adminNote || '',
        attachments,
      });
      emailSent = true;
    } catch (err) {
      emailError = err.message;
      console.error('Email send failed:', err);
    }

    const shortNote = (adminNote || '').substring(0, 2500);
    const updated = await prisma.conferenceRegistration.update({
      where: { id },
      data: {
        status: decision,
        adminNote: shortNote,
        reviewedBy: reviewedBy || 'Admin',
        reviewedAt: new Date(),
        emailSent,
        emailSentAt: emailSent ? new Date() : null,
        pdfUrl: pdfAttachment || null, // ✅ حفظ URL الملف
      },
    });

    return NextResponse.json({
      success: true,
      registration: updated,
      emailSent,
      emailError: emailError || null,
      warning: !emailSent ? 'تم حفظ القرار لكن فشل إرسال البريد' : null,
    });

  } catch (error) {
    console.error('Review error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
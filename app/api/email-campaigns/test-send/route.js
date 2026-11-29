import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/lib/adminAuth';
import nodemailer from 'nodemailer';
import dns from 'node:dns';

const BRAND = {
  navy: '#0D1B2A',
  gold: '#D4AF37',
  goldLight: '#F4D78B',
  bg: '#F7F9FC',
  border: '#E6EBF1',
  slate: '#2C3E50',
};

const FONT = "'Cairo','Tajawal','Segoe UI',Tahoma,Arial,sans-serif";

const CONFERENCE = {
  nameAr: 'المؤتمر العلمي الثاني عشر لأمراض الباطنة',
  nameEn: 'The 12th Conference of Internal Medicine',
  org: 'مجمع ناصر الطبي – غزة',
};

const LOGO_URL = process.env.EMAIL_LOGO_URL || '';

function wrapWithTemplate(htmlBody, subject) {
  const emblem = LOGO_URL
    ? `<img src="${LOGO_URL}" alt="${CONFERENCE.nameAr}" width="84" style="display:block;margin:0 auto;border:0;max-width:84px;height:auto;" />`
    : `<div style="color:${BRAND.gold};font-size:18px;letter-spacing:10px;">&#9670; &#9670; &#9670;</div>`;

  const values = ['خبرة علمية', 'معايير عالية', 'شراكة طبية', 'خبرة عالمية']
    .map(v =>
      `<td align="center" style="padding:0 4px;color:${BRAND.slate};font-size:11px;">
        <span style="color:${BRAND.gold};">&#9670;</span>&nbsp;${v}
      </td>`
    ).join('');

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet"/>
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:${FONT};">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:32px 12px;">
    <tr><td align="center">

      <table role="presentation" width="600" cellpadding="0" cellspacing="0"
        style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #EADFB8;border-radius:20px;overflow:hidden;box-shadow:0 6px 24px rgba(13,27,42,0.08);">

        <!-- خط ذهبي علوي -->
        <tr><td style="height:5px;background:${BRAND.gold};font-size:0;">&nbsp;</td></tr>

        <!-- الشعار + اسم المؤتمر -->
        <tr>
          <td align="center" style="padding:30px 36px 8px;">
            ${emblem}
            <div style="margin-top:14px;color:${BRAND.navy};font-size:20px;font-weight:800;line-height:1.5;">
              ${CONFERENCE.nameAr}
            </div>
            <div style="margin-top:2px;color:${BRAND.gold};font-size:12px;letter-spacing:1.2px;direction:ltr;">
              ${CONFERENCE.nameEn}
            </div>
          </td>
        </tr>

        <!-- فاصل ذهبي -->
        <tr>
          <td style="padding:14px 36px 0;">
            <div style="height:1px;background:linear-gradient(90deg,transparent,${BRAND.goldLight},transparent);"></div>
          </td>
        </tr>

        <!-- المحتوى -->
        <tr>
          <td style="padding:28px 36px;color:${BRAND.slate};font-size:15px;line-height:2;text-align:right;direction:rtl;">
            ${htmlBody}
          </td>
        </tr>

        <!-- شريط القيم -->
        <tr>
          <td style="background:${BRAND.bg};border-top:1px solid ${BRAND.border};padding:12px 16px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>${values}</tr>
            </table>
          </td>
        </tr>

        <!-- الفوتر -->
        <tr>
          <td align="center" style="background:${BRAND.navy};padding:22px 24px;border-top:3px solid ${BRAND.gold};">
            <div style="color:${BRAND.gold};font-size:14px;font-weight:700;">
              اللجنة التحضيرية للمؤتمر الثاني عشر لأمراض الباطنة
            </div>
            <div style="margin-top:4px;color:#A9B7C6;font-size:12px;">${CONFERENCE.org}</div>
            <div style="margin-top:8px;color:#6F8196;font-size:11px;direction:ltr;">${CONFERENCE.nameEn}</div>
          </td>
        </tr>

      </table>

      <p style="margin:14px 0 0;color:#8A97A6;font-size:11px;">
        هذه رسالة تلقائية، يرجى عدم الرد عليها مباشرة.
      </p>

    </td></tr>
  </table>
</body>
</html>`;
}

export async function POST(request) {
  const authError = requireAdmin(request);
  if (authError) return authError;

  const { testEmail, subject, htmlBody, senderName } = await request.json();

  if (!testEmail || !subject || !htmlBody)
    return NextResponse.json({ error: 'بيانات ناقصة' }, { status: 400 });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(testEmail))
    return NextResponse.json({ error: 'بريد إلكتروني غير صالح' }, { status: 400 });

  try {
    const SMTP_HOST = 'smtp.gmail.com';
    const PORT = Number(process.env.EMAIL_PORT) || 465;
    const { address } = await dns.promises.lookup(SMTP_HOST, { family: 4 });

    const transporter = nodemailer.createTransport({
      host: address, port: PORT, secure: PORT === 465,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      tls: { servername: SMTP_HOST },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const FROM = `"${senderName || CONFERENCE.nameAr}" <${process.env.EMAIL_USER}>`;
    const wrappedHtml = wrapWithTemplate(htmlBody, subject);

    await transporter.sendMail({
      from: FROM,
      to: testEmail,
      subject: `[اختبار] ${subject}`,
      html: wrappedHtml,
    });

    return NextResponse.json({ message: 'تم إرسال الإيميل التجريبي بنجاح' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
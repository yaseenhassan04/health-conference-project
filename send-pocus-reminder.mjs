import nodemailer from 'nodemailer';
import dns from 'node:dns';

/* ------------------------------------------------------------------ */
/* إعدادات الإرسال (المنفذ 587 STARTTLS + IPv4 + إعادة المحاولة)      */
/* ------------------------------------------------------------------ */
const SMTP_HOST = 'smtp.gmail.com';
const PORT = Number(process.env.EMAIL_PORT) || 587;

const SENDER_NAME = 'المؤتمر الثاني عشر لأمراض الباطنة';
const FROM = `"${SENDER_NAME}" <${process.env.EMAIL_USER}>`;
const LOGO_URL = process.env.EMAIL_LOGO_URL || '';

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

const WORKSHOP = {
  name: 'ورشة الالتراساوند (POCUS)',
  speaker: 'د. محمد قنديل',
  date: 'غداً الخميس، 3 ديسمبر 2026',
  time: 'الساعة 9:00 صباحاً',
  venue: 'مجمع ناصر الطبي – غزة', // عدّل اسم القاعة إذا كان محدداً
};

/* ------------------------------------------------------------------ */
/* قائمة المسجلين الـ 20 في ورشة POCUS (W5)                         */
/* ------------------------------------------------------------------ */
const PARTICIPANTS = [
  { fullName: 'اسامه شحد سويعد', email: 'osweid98@gmail.com' },
  { fullName: 'محمود رياض ابو لبدة', email: 'lebdamahmood@gmail.com' },
  { fullName: 'بشار هشام كلخ', email: 'bhhak99@gmail.com' },
  { fullName: 'ياسمين رساض عبدالهادي حسان', email: 'hassanyasmin714@gmail.com' },
  { fullName: 'احمد محمد حموده', email: 'ahmad6666dh@gmail.com' },
  { fullName: 'عبدالرحيم زكريا يحيى الاسطل', email: 'abdelraheemastal@gmail.com' },
  { fullName: 'ابراهيم اسماعيل', email: 'ibbraheem2015@gmail.com' },
  { fullName: 'أكرم عبد القادر محمد جربوع', email: 'akram.jarbou.96@gmail.com' },
  { fullName: 'لؤي ماجد عوض القدرة', email: 'loaimajed.1998@gamil.com' }, // تأكد من صحة الإيميل (gamil.com vs gmail.com)
  { fullName: 'عبدالله خالد صيام', email: 'seyamabd@gmail.com' },
  { fullName: 'يزن طلعت محمد ابو دقه', email: 'yazandaqqa2020@gmail.com' },
  { fullName: 'قسام فضل فريج عابد', email: 'qassam.abad@gmail.com' },
  { fullName: 'عبدالله كمال الأسطل', email: 'abedastal@gmail.com' },
  { fullName: 'براء عاطف محمد شكر', email: 'baraashukur@gmail.com' },
  { fullName: 'مصعب أحمد الحلاق', email: 'mosabhallaq@gmail.com' },
  { fullName: 'حسن خميس محمد المحلاوي', email: 'hasanmah291196@gmail.com' },
  { fullName: 'راغب نور راغب فارس', email: 'ragheb.fares1912@gmail.com' },
  { fullName: 'حسن حسام البلعاوي', email: 'halbalawy67@gmail.com' },
  { fullName: 'بلال حمدان مرشد القاضي', email: 'belal57@hotmail.com' },
  { fullName: 'مسلم محمد مسلم ابو خليل', email: 'doc.safeer@gmail.com' },
];

const esc = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let cachedTransporter = null;

async function createTransporter() {
  const { address } = await dns.promises.lookup(SMTP_HOST, { family: 4 });

  return nodemailer.createTransport({
    host: address,
    port: PORT,
    secure: PORT === 465,
    requireTLS: PORT === 587,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: { servername: SMTP_HOST },
    connectionTimeout: 20000,
    greetingTimeout: 20000,
    socketTimeout: 30000,
  });
}

async function getTransporter(forceNew = false) {
  if (forceNew && cachedTransporter) {
    try {
      cachedTransporter.close();
    } catch {}
    cachedTransporter = null;
  }

  if (!cachedTransporter) {
    cachedTransporter = await createTransporter();
  }

  return cachedTransporter;
}

async function deliver({ to, subject, html }) {
  try {
    const transporter = await getTransporter(false);
    await transporter.sendMail({ from: FROM, to, subject, html });
  } catch {
    const freshTransporter = await getTransporter(true);
    await freshTransporter.sendMail({ from: FROM, to, subject, html });
  }
}

function buildReminderHtml(fullName, subject) {
  const preheader = `نذكركم ببدء ${WORKSHOP.name} غداً في تمام الساعة 9:00 صباحاً.`;

  const emblem = LOGO_URL
    ? `<img src="${esc(LOGO_URL)}" alt="${esc(CONFERENCE.nameAr)}" width="84" style="display:block;margin:0 auto;border:0;outline:none;max-width:84px;height:auto;" />`
    : `<div style="color:${BRAND.gold};font-size:18px;letter-spacing:10px;line-height:1;">&#9670; &#9670; &#9670;</div>`;

  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="color-scheme" content="light only"/>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet"/>
  <title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:${FONT};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:32px 12px;">
    <tr><td align="center">

      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #EADFB8;border-radius:20px;overflow:hidden;box-shadow:0 6px 24px rgba(13,27,42,0.08);">

        <tr><td style="height:5px;background:${BRAND.gold};font-size:0;line-height:0;">&nbsp;</td></tr>

        <tr>
          <td align="center" style="padding:30px 36px 8px;">
            ${emblem}
            <div style="margin-top:14px;color:${BRAND.navy};font-size:20px;font-weight:800;line-height:1.5;">${CONFERENCE.nameAr}</div>
            <div style="margin-top:2px;color:${BRAND.gold};font-size:12px;letter-spacing:1.2px;direction:ltr;">${CONFERENCE.nameEn}</div>
          </td>
        </tr>

        <tr><td style="padding:14px 36px 0;"><div style="height:1px;background:linear-gradient(90deg,transparent,${BRAND.goldLight},transparent);"></div></td></tr>

        <tr>
          <td align="center" style="padding:22px 36px 4px;">
            <span style="display:inline-block;padding:9px 28px;border-radius:999px;background:${BRAND.navy};color:${BRAND.gold};font-size:14px;font-weight:700;">
              &#9200;&nbsp; تذكير بموعد الورشة التدريبية
            </span>
          </td>
        </tr>

        <tr>
          <td style="padding:18px 36px 4px;color:${BRAND.slate};font-size:15px;line-height:2;text-align:right;">
            <p style="margin:0 0 6px;">عزيزي/عزيزتي <strong style="color:${BRAND.navy};">${esc(fullName)}</strong>،</p>
            <p style="margin:0;">
              نود إعلامكم بأن <strong style="color:${BRAND.navy};">${WORKSHOP.name}</strong> (${WORKSHOP.speaker}) ستبدأ <strong style="color:${BRAND.navy};">غداً في تمام الساعة 9:00 صباحاً</strong>. نرجو الالتزام بالموعد.
            </p>
          </td>
        </tr>

        <tr>
          <td style="padding:22px 36px 6px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${BRAND.gold};border-radius:14px;background:#FFFFFF;">
              <tr>
                <td align="center" style="padding:18px 16px 10px;">
                  <div style="color:${BRAND.slate};font-size:12px;">موعد البدء</div>
                  <div style="color:${BRAND.navy};font-size:24px;font-weight:800;margin-top:4px;">${WORKSHOP.time}</div>
                  <div style="color:${BRAND.gold};font-size:13px;font-weight:700;margin-top:2px;">${WORKSHOP.date}</div>
                </td>
              </tr>
              <tr><td style="padding:0 24px;"><div style="height:1px;background:${BRAND.border};"></div></td></tr>
              <tr>
                <td align="center" style="padding:14px 24px 16px;">
                  <div style="color:${BRAND.slate};font-size:12px;">المكان</div>
                  <div style="color:${BRAND.navy};font-size:14px;font-weight:700;margin-top:2px;">${WORKSHOP.venue}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:12px 36px 0;">
            <div style="background:${BRAND.bg};border-right:4px solid ${BRAND.gold};border-radius:10px;padding:12px 16px;color:${BRAND.slate};font-size:13px;line-height:1.8;">
              يرجى الحضور قبل الموعد بوقت كافٍ للاستعداد لبدء الورشة في تمام الساعة 9:00 صباحاً.
            </div>
          </td>
        </tr>

        <tr>
          <td style="padding:18px 36px 26px;color:${BRAND.slate};font-size:14px;text-align:right;">
            نتطلع إلى حضوركم ومشاركتكم.
          </td>
        </tr>

        <tr>
          <td align="center" style="background:${BRAND.navy};padding:22px 24px;border-top:3px solid ${BRAND.gold};">
            <div style="color:${BRAND.gold};font-size:14px;font-weight:700;">اللجنة التحضيرية للمؤتمر الثاني عشر لأمراض الباطنة</div>
            <div style="margin-top:4px;color:#A9B7C6;font-size:12px;">${CONFERENCE.org}</div>
            <div style="margin-top:8px;color:#6F8196;font-size:11px;direction:ltr;">${CONFERENCE.nameEn}</div>
          </td>
        </tr>

      </table>

      <p style="margin:14px 0 0;color:#8A97A6;font-size:11px;">هذه رسالة تلقائية، يرجى عدم الرد عليها مباشرة.</p>

    </td></tr>
  </table>
</body>
</html>`;
}

async function main() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error('❌ تأكد من ضبط EMAIL_USER و EMAIL_PASS في متغيرات البيئة.');
    process.exit(1);
  }

  const subject = `تذكير: بدء ${WORKSHOP.name} غداً الساعة 9:00 صباحاً`;
  let sentCount = 0;
  const failed = [];

  for (let i = 0; i < PARTICIPANTS.length; i++) {
    const person = PARTICIPANTS[i];
    const html = buildReminderHtml(person.fullName, subject);

    try {
      await deliver({ to: person.email, subject, html });
      sentCount++;
      console.log(`✅ [${i + 1}/${PARTICIPANTS.length}] تم الإرسال إلى: ${person.email} (${person.fullName})`);
    } catch (err) {
      failed.push({ ...person, reason: err.message });
      console.error(`❌ [${i + 1}/${PARTICIPANTS.length}] فشل الإرسال إلى: ${person.email} — ${err.message}`);
    }

    if (i < PARTICIPANTS.length - 1) {
      await sleep(1000);
    }
  }

  if (cachedTransporter) {
    try {
      cachedTransporter.close();
    } catch {}
  }

  console.log('\n--- ملخص الإرسال ---');
  console.log(`تم الإرسال بنجاح: ${sentCount} من ${PARTICIPANTS.length}`);
  if (failed.length > 0) {
    console.log('الرسائل التي فشلت:', failed);
  }
}

main();
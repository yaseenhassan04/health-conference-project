/**
 * سكريبت نقل البيانات القديمة → جدول WorkshopReg الجديد
 * 
 * شغّله مرة واحدة فقط قبل أو بعد migration الـ schema:
 *   node migrate-workshops-data.js
 * 
 * آمن تماماً: ما يحذف شي من الجداول القديمة
 */

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  let inserted = 0;
  let skipped  = 0;
  const errors = [];

  // ═══════════════════════════════════════════════════
  // 1. نقل بيانات BronchoscopyRegistration
  //    (جدول bronchoscopy_registrations)
  //    → workshop = "bronchoscopy"
  // ═══════════════════════════════════════════════════
  console.log("\n── نقل بيانات Bronchoscopy ──");
  const broncho = await prisma.bronchoscopyRegistration.findMany();
  console.log(`   وجدنا ${broncho.length} سجل`);

  for (const r of broncho) {
    try {
      await prisma.workshopReg.create({
        data: {
          workshop:   "bronchoscopy",
          fullNameAr: r.fullNameAr,
          fullNameEn: r.fullNameEn || "",
          email:      r.email.toLowerCase().trim(),
          whatsapp:   r.whatsapp,
          specialty:  r.specialty,
          workplace:  r.workplace,
          createdAt:  r.createdAt,   // نحافظ على التاريخ الأصلي
        },
      });
      inserted++;
      console.log(`   ✅ ${r.fullNameAr} (${r.email})`);
    } catch (e) {
      if (e.code === "P2002") {
        // مسجل مسبقاً — تخطّى
        skipped++;
        console.log(`   ⏭  تخطّى (موجود): ${r.email}`);
      } else {
        errors.push({ source: "bronchoscopy", id: r.id, email: r.email, err: e.message });
        console.error(`   ❌ خطأ: ${r.email} — ${e.message}`);
      }
    }
  }

  // ═══════════════════════════════════════════════════
  // 2. نقل بيانات WorkshopRegistration القديم
  //    حقل workshops ممكن يكون:
  //    - "bronchoscopy"
  //    - "pocus"
  //    - "bronchoscopy,pocus" أو "pocus,bronchoscopy" (مسجل في الاثنين)
  // ═══════════════════════════════════════════════════
  console.log("\n── نقل بيانات WorkshopRegistration القديم ──");
  const oldRegs = await prisma.workshopRegistration.findMany();
  console.log(`   وجدنا ${oldRegs.length} سجل`);

  for (const r of oldRegs) {
    // نحوّل حقل workshops لقائمة مفاتيح
    const raw = (r.workshops || "").toLowerCase();
    const keys = [];
    if (raw.includes("bronchoscopy")) keys.push("bronchoscopy");
    if (raw.includes("pocus"))        keys.push("pocus");

    if (keys.length === 0) {
      console.log(`   ⚠️  مش واضح الورشة: "${r.workshops}" — ${r.email}`);
      skipped++;
      continue;
    }

    for (const workshop of keys) {
      try {
        await prisma.workshopReg.create({
          data: {
            workshop,
            fullNameAr: r.fullNameAr,
            fullNameEn: r.fullNameEn || "",
            email:      r.email.toLowerCase().trim(),
            whatsapp:   r.whatsapp || r.phone || "",
            specialty:  r.specialty,
            workplace:  r.workplace,
            createdAt:  r.createdAt,
          },
        });
        inserted++;
        console.log(`   ✅ ${r.fullNameAr} → ${workshop}`);
      } catch (e) {
        if (e.code === "P2002") {
          skipped++;
          console.log(`   ⏭  تخطّى (موجود): ${r.email} → ${workshop}`);
        } else {
          errors.push({ source: "old_workshop", id: r.id, email: r.email, workshop, err: e.message });
          console.error(`   ❌ خطأ: ${r.email} → ${workshop} — ${e.message}`);
        }
      }
    }
  }

  // ═══════════════════════════════════════════════════
  // ملخص
  // ═══════════════════════════════════════════════════
  console.log("\n══════════════════════════════");
  console.log(`✅ تم إدراج:  ${inserted} سجل`);
  console.log(`⏭  تخطّى:    ${skipped}  (مكرر أو غير واضح)`);
  console.log(`❌ أخطاء:    ${errors.length}`);
  if (errors.length) {
    console.log("\nتفاصيل الأخطاء:");
    errors.forEach(e => console.log(`  - [${e.source}] id=${e.id} ${e.email}: ${e.err}`));
  }
  console.log("══════════════════════════════\n");
}

main()
  .catch(e => { console.error("فشل السكريبت:", e); process.exit(1); })
  .finally(() => prisma.$disconnect());

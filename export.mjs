import { PrismaClient } from "@prisma/client";
import { writeFileSync } from "fs";

const prisma = new PrismaClient();

const WORKSHOP_NAMES = {
  w1: "Safe ED Skills",
  w2: "Challenge Cases in DM",
  w3: "Electrolytes Is Not Just a Number",
  w4: "Gastroenterology Knowledge & Skills",
  w5: "POCUS",
  bronchoscopy: "Bronchoscopy",
  pocus: "POCUS (ديسمبر)",
};

const old = await prisma.workshopRegistration.findMany({ orderBy: { createdAt: "asc" } });
const newRegs = await prisma.workshopReg.findMany({ orderBy: { createdAt: "asc" } });
await prisma.$disconnect();

const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const oldRows = old.map((r) => {
  const ws = (() => { try { return JSON.parse(r.workshops); } catch { return []; } })();
  const wsNames = ws.map((id) => WORKSHOP_NAMES[id] || id).join(" | ");
  return [esc(r.id),esc(r.fullNameAr),esc(r.fullNameEn),esc(r.email),esc(r.phone),esc(r.whatsapp),esc(r.specialty),esc(r.workplace),esc(r.yearsExp||""),esc(wsNames),esc(r.createdAt?.toISOString?.()??""),esc("نوفمبر")].join(",");
});

const newRows = newRegs.map((r) => {
  return [esc(r.id),esc(r.fullNameAr),esc(r.fullNameEn||""),esc(r.email),esc(""),esc(r.whatsapp),esc(r.specialty),esc(r.workplace),esc(""),esc(WORKSHOP_NAMES[r.workshop]||r.workshop),esc(r.createdAt?.toISOString?.()??""),esc("ديسمبر")].join(",");
});

const header = ["ID","الاسم بالعربي","الاسم بالإنجليزي","البريد","الهاتف","واتساب","التخصص","جهة العمل","سنوات الخبرة","الورشات","تاريخ التسجيل","المجموعة"].map(esc).join(",");

writeFileSync("workshop_registrations.csv", "\uFEFF" + [header,...oldRows,...newRows].join("\n"), "utf8");
console.log(`✅ تم! القديم: ${old.length} | الجديد: ${newRegs.length} | المجموع: ${old.length+newRegs.length}`);
console.log(`📁 الملف: workshop_registrations.csv`);
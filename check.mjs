import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const old = await prisma.workshopRegistration.findMany();
console.log("WorkshopRegistration (القديم):", old.length, "سجل");

const newRegs = await prisma.workshopReg.findMany();
console.log("WorkshopReg (الجديد):", newRegs.length, "سجل");

if (old.length > 0) {
  console.log("\n=== البيانات القديمة ===");
  old.forEach(r => console.log(r.fullNameAr, "|", r.email, "|", r.workshops));
}

await prisma.$disconnect();
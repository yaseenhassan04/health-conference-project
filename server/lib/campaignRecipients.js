import prisma from '@/server/db/prisma';

/**
 * Returns a deduplicated array of recipient objects.
 * audienceType: 'ALL' | 'CONFERENCE' | 'WORKSHOP' | 'MANUAL'
 * workshopNames: string[]  (for WORKSHOP type)
 * manualEmails:  string[]  (for MANUAL type)
 * filters: { status?: string }  (for CONFERENCE type)
 */
export async function buildRecipientList({ audienceType, workshopNames = [], manualEmails = [], filters = {} }) {
  const seen = new Set();
  const recipients = [];

  function add(email, fullName, regNumber, source) {
    const key = email.toLowerCase().trim();
    if (!key || !key.includes('@') || seen.has(key)) return;
    seen.add(key);
    recipients.push({ email: key, fullName: fullName || '', regNumber: regNumber || '', sourceTable: source });
  }

  if (audienceType === 'ALL' || audienceType === 'CONFERENCE') {
    const where = {};
    if (filters.status) where.status = filters.status;
    const rows = await prisma.conferenceRegistration.findMany({ where, select: { email: true, fullName: true, regNumber: true } });
    rows.forEach(r => add(r.email, r.fullName, r.regNumber, 'ConferenceRegistration'));
  }

  if (audienceType === 'ALL' || audienceType === 'WORKSHOP') {
    const where = workshopNames.length ? { workshop: { in: workshopNames } } : {};
    const rows = await prisma.workshopReg.findMany({ where, select: { email: true, fullNameAr: true } });
    rows.forEach(r => add(r.email, r.fullNameAr, '', 'WorkshopReg'));

    // Also include Bronchoscopy if no specific workshop filter, or if bronchoscopy is selected
    if (!workshopNames.length || workshopNames.includes('برونشوسكوبي')) {
      const bronch = await prisma.bronchoscopyRegistration.findMany({ select: { email: true, fullNameAr: true } });
      bronch.forEach(r => add(r.email, r.fullNameAr, '', 'BronchoscopyRegistration'));
    }
  }

  if (audienceType === 'MANUAL') {
    manualEmails.forEach(e => add(e, '', '', 'Manual'));
  }

  return recipients;
}

export async function getDistinctWorkshops() {
  const rows = await prisma.$queryRaw`SELECT DISTINCT workshop FROM workshop_registrations ORDER BY workshop`;
  const bronch = [{ workshop: 'برونشوسكوبي (Bronchoscopy Workshop)' }];
  return [...rows, ...bronch].map(r => r.workshop);
}

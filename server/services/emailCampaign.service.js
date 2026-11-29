import prisma from '@/server/db/prisma';
import { deliver } from '@/server/services/sendEmail.service'; // reuse existing

const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 1000;

function resolvePlaceholders(html, recipient) {
  return html
    .replace(/\{\{fullName\}\}/g, recipient.fullName || '')
    .replace(/\{\{email\}\}/g, recipient.email || '')
    .replace(/\{\{registrationNumber\}\}/g, recipient.regNumber || '');
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Launches the campaign in the background (fire-and-forget from the API route).
 * Uses DB status to track progress — safe to restart after crash.
 */
export async function launchCampaign(campaignId) {
  await prisma.emailCampaign.update({
    where: { id: campaignId },
    data: { status: 'SENDING', startedAt: new Date() },
  });

  const campaign = await prisma.emailCampaign.findUnique({
    where: { id: campaignId },
    include: { attachments: true, recipients: { where: { status: 'PENDING' } } },
  });

  if (!campaign) return;

  // Build nodemailer attachment objects from stored files
  const attachments = campaign.attachments.map(a => ({
    filename: a.filename,
    path: `./uploads/campaign-attachments/${a.storedName}`,
  }));

  const batches = [];
  for (let i = 0; i < campaign.recipients.length; i += BATCH_SIZE) {
    batches.push(campaign.recipients.slice(i, i + BATCH_SIZE));
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const batch of batches) {
    await Promise.allSettled(
      batch.map(async (recipient) => {
        const resolvedHtml = resolvePlaceholders(campaign.htmlBody, recipient);
        try {
          await deliver({
            to: recipient.email,
            subject: campaign.subject,
            html: resolvedHtml,
            attachments,
          });
          await prisma.emailCampaignRecipient.update({
            where: { id: recipient.id },
            data: { status: 'SENT', sentAt: new Date() },
          });
          sentCount++;
        } catch (err) {
          await prisma.emailCampaignRecipient.update({
            where: { id: recipient.id },
            data: { status: 'FAILED', errorMsg: err.message || 'Unknown error' },
          });
          failedCount++;
        }
      })
    );
    await sleep(BATCH_DELAY_MS);
  }

  const finalStatus = failedCount > 0 && sentCount === 0
    ? 'FAILED'
    : failedCount > 0
    ? 'COMPLETED_WITH_ERRORS'
    : 'COMPLETED';

  await prisma.emailCampaign.update({
    where: { id: campaignId },
    data: {
      status: finalStatus,
      sentCount,
      failedCount,
      pendingCount: 0,
      completedAt: new Date(),
    },
  });
}

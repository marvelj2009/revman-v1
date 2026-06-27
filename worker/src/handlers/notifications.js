// Notification dispatch. In production each channel maps to a provider adapter
// (SMS gateway, email, WhatsApp Business API) behind this single interface, with
// delivery receipts written back. For now it logs, so the worker is runnable.

export function dispatchNotification(job, { logger = console } = {}) {
  if (job.kind !== 'notification.queued') return { sent: false, reason: 'not a notification job' };
  // TODO: swap for real provider adapters (Hubtel/MNotify SMS, SMTP, WhatsApp).
  logger.log(`[notify] ${job.channel} -> ${job.to} :: template=${job.template} ref=${job.ref}`);
  return { sent: true, channel: job.channel, to: job.to, template: job.template };
}

import { runBackup } from "./backup_db.mjs";

// Automated periodic backup daemon for Docker sidecars or standalone background tasks
const intervalHours = Number.parseFloat(process.env.BACKUP_INTERVAL_HOURS || "24");
const intervalMs = Math.max(1, intervalHours) * 60 * 60 * 1000;

console.log(`[${new Date().toISOString()}] [BACKUP_DAEMON] Backup daemon started. Interval: ${intervalHours} hours.`);

async function trigger() {
  try {
    await runBackup();
  } catch (error) {
    console.error(`[${new Date().toISOString()}] [BACKUP_DAEMON] Scheduled backup failed:`, error);
  }
}

// Trigger initial backup after 60 seconds of startup
setTimeout(trigger, 60 * 1000);

// Schedule recurring interval
setInterval(trigger, intervalMs);

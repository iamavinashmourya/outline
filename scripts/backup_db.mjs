import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

// Online SQLite Backup Script using non-blocking SQLite VACUUM INTO
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const dbPath = process.env.DATABASE_PATH
  ? (path.isAbsolute(process.env.DATABASE_PATH) ? process.env.DATABASE_PATH : path.resolve(projectRoot, process.env.DATABASE_PATH))
  : path.resolve(projectRoot, "data", "courseit.sqlite");

const backupDir = process.env.BACKUP_DIR
  ? (path.isAbsolute(process.env.BACKUP_DIR) ? process.env.BACKUP_DIR : path.resolve(projectRoot, process.env.BACKUP_DIR))
  : path.resolve(projectRoot, "backups");

const retentionDays = Number.parseInt(process.env.BACKUP_RETENTION_DAYS || "14", 10);

export async function runBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  console.log(`[${new Date().toISOString()}] [BACKUP] Initiating online SQLite backup...`);
  console.log(`[${new Date().toISOString()}] [BACKUP] Source: ${dbPath}`);
  console.log(`[${new Date().toISOString()}] [BACKUP] Destination Directory: ${backupDir}`);

  if (!fs.existsSync(dbPath)) {
    throw new Error(`Source database does not exist at ${dbPath}`);
  }

  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const rawSnapshotPath = path.join(backupDir, `snapshot-${timestamp}.sqlite`);
  const compressedBackupPath = path.join(backupDir, `outline-backup-${timestamp}.sqlite.gz`);

  // Dynamically import database module
  const { db } = await import("../src/db.mjs");

  // Step 1: Execute online non-blocking VACUUM INTO snapshot
  console.log(`[${new Date().toISOString()}] [BACKUP] Executing VACUUM INTO snapshot...`);
  db.prepare("VACUUM INTO ?").run(rawSnapshotPath);

  // Step 2: Compress the snapshot with gzip
  console.log(`[${new Date().toISOString()}] [BACKUP] Compressing snapshot to gzip archive...`);
  await new Promise((resolve, reject) => {
    const readStream = fs.createReadStream(rawSnapshotPath);
    const writeStream = fs.createWriteStream(compressedBackupPath);
    const gzip = zlib.createGzip({ level: 9 });

    readStream.pipe(gzip).pipe(writeStream)
      .on("finish", resolve)
      .on("error", reject);
  });

  // Remove the uncompressed snapshot file
  fs.unlinkSync(rawSnapshotPath);

  const stats = fs.statSync(compressedBackupPath);
  console.log(`[${new Date().toISOString()}] [BACKUP] Snapshot created successfully: ${path.basename(compressedBackupPath)} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);

  // Step 3: Retention cleanup
  pruneOldBackups(backupDir, retentionDays);

  return compressedBackupPath;
}

function pruneOldBackups(dir, maxDays) {
  const cutoffMs = Date.now() - (maxDays * 24 * 60 * 60 * 1000);
  const files = fs.readdirSync(dir);
  let prunedCount = 0;

  for (const file of files) {
    if (!file.startsWith("outline-backup-") || !file.endsWith(".sqlite.gz")) continue;
    const fullPath = path.join(dir, file);
    try {
      const stats = fs.statSync(fullPath);
      if (stats.mtimeMs < cutoffMs) {
        fs.unlinkSync(fullPath);
        prunedCount++;
        console.log(`[${new Date().toISOString()}] [BACKUP] Pruned expired backup archive: ${file}`);
      }
    } catch {}
  }

  if (prunedCount === 0) {
    console.log(`[${new Date().toISOString()}] [BACKUP] Retention check complete. No expired backups to prune.`);
  }
}

// Run immediately if executed directly via CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  runBackup()
    .then(archive => {
      console.log(`[SUCCESS] Backup archive generated at: ${archive}`);
      process.exit(0);
    })
    .catch(error => {
      console.error(`[ERROR] Backup failed:`, error);
      process.exit(1);
    });
}

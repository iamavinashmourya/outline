import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

// Safe Disaster Recovery SQLite Database Restore Script
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");

const backupArchive = process.argv[2];
if (!backupArchive) {
  console.error("Usage: node scripts/restore_db.mjs <path-to-backup.sqlite.gz>");
  process.exit(1);
}

const targetDbPath = process.env.DATABASE_PATH
  ? (path.isAbsolute(process.env.DATABASE_PATH) ? process.env.DATABASE_PATH : path.resolve(projectRoot, process.env.DATABASE_PATH))
  : path.resolve(projectRoot, "data", "courseit.sqlite");

async function restore() {
  const resolvedArchive = path.resolve(process.cwd(), backupArchive);
  if (!fs.existsSync(resolvedArchive)) {
    throw new Error(`Backup file not found at: ${resolvedArchive}`);
  }

  console.log(`[RESTORE] Source Archive: ${resolvedArchive}`);
  console.log(`[RESTORE] Target Database: ${targetDbPath}`);

  const tempDecompressPath = targetDbPath + ".restore-temp";

  // Step 1: Decompress to temporary file
  console.log("[RESTORE] Decompressing archive...");
  await new Promise((resolve, reject) => {
    const read = fs.createReadStream(resolvedArchive);
    const write = fs.createWriteStream(tempDecompressPath);
    const gunzip = zlib.createGunzip();
    read.pipe(gunzip).pipe(write)
      .on("finish", resolve)
      .on("error", reject);
  });

  // Step 2: Validate database integrity before applying
  console.log("[RESTORE] Running integrity check on restored snapshot...");
  const tempDb = new DatabaseSync(tempDecompressPath, { readOnly: true });
  const check = tempDb.prepare("PRAGMA integrity_check").get();
  tempDb.close();

  if (!check || check.integrity_check !== "ok") {
    fs.unlinkSync(tempDecompressPath);
    throw new Error(`Snapshot failed integrity check: ${JSON.stringify(check)}`);
  }
  console.log("[RESTORE] Snapshot integrity verified: OK");

  // Step 3: Backup current database if it exists
  if (fs.existsSync(targetDbPath)) {
    const emergencyBackup = targetDbPath + `.pre-restore-${Date.now()}`;
    console.log(`[RESTORE] Preserving current database to: ${emergencyBackup}`);
    fs.copyFileSync(targetDbPath, emergencyBackup);
  }

  // Step 4: Atomic replacement
  console.log("[RESTORE] Applying restored database atomically...");
  fs.renameSync(tempDecompressPath, targetDbPath);

  // Remove existing WAL and SHM files to prevent state inconsistency
  try { fs.unlinkSync(targetDbPath + "-wal"); } catch {}
  try { fs.unlinkSync(targetDbPath + "-shm"); } catch {}

  console.log("[RESTORE] Database restored successfully!");
}

restore().catch(err => {
  console.error("[RESTORE ERROR]", err.message);
  process.exit(1);
});

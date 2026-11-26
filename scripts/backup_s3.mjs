import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHmac, createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { runBackup } from "./backup_db.mjs";

// Native AWS Signature v4 (SigV4) Offsite Cloud Backup Exporter (Zero npm dependencies)
const bucket = process.env.S3_BACKUP_BUCKET;
const region = process.env.AWS_REGION || "us-east-1";
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
const endpoint = process.env.S3_ENDPOINT || `https://${bucket}.s3.${region}.amazonaws.com`;

function hmac(key, data) {
  return createHmac("sha256", key).update(data).digest();
}

function getSignatureKey(key, dateStamp, regionName, serviceName) {
  const kDate = hmac("AWS4" + key, dateStamp);
  const kRegion = hmac(kDate, regionName);
  const kService = hmac(kRegion, serviceName);
  return hmac(kService, "aws4_request");
}

export async function uploadToOffsiteCloud(localFilePath) {
  if (!bucket || !accessKeyId || !secretAccessKey) {
    console.log("[OFFSITE_BACKUP] S3 credentials not configured. Skipping offsite sync.");
    return null;
  }

  const fileName = path.basename(localFilePath);
  const fileBytes = fs.readFileSync(localFilePath);
  const payloadHash = createHash("sha256").update(fileBytes).digest("hex");

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);

  const url = new URL(`/${fileName}`, endpoint.endsWith("/") ? endpoint : endpoint + "/");
  const host = url.host;
  const canonicalUri = `/${encodeURIComponent(fileName)}`;

  console.log(`[OFFSITE_BACKUP] Uploading ${fileName} (${(fileBytes.length / 1024 / 1024).toFixed(2)} MB) to S3/R2 bucket ${bucket}...`);

  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    createHash("sha256").update(canonicalRequest).digest("hex")
  ].join("\n");

  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, "s3");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  const authorizationHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(url.toString(), {
    method: "PUT",
    headers: {
      "Host": host,
      "x-amz-date": amzDate,
      "x-amz-content-sha256": payloadHash,
      "Authorization": authorizationHeader,
      "Content-Type": "application/gzip",
      "Content-Length": String(fileBytes.length)
    },
    body: fileBytes
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloud backup upload failed (${response.status}): ${errorText}`);
  }

  console.log(`[OFFSITE_BACKUP] Upload successful: s3://${bucket}/${fileName}`);
  return `s3://${bucket}/${fileName}`;
}

// CLI Execution entrypoint
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  runBackup()
    .then(localArchive => uploadToOffsiteCloud(localArchive))
    .then(() => {
      console.log("[OFFSITE_BACKUP] End-to-end offsite replication complete.");
      process.exit(0);
    })
    .catch(err => {
      console.error("[OFFSITE_BACKUP ERROR]", err);
      process.exit(1);
    });
}

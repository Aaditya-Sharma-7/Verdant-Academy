const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const env = require("../src/config/env.config");

/**
 * Verdant Academy - Database Backup Utility
 * Exports all MongoDB collections to JSON files in a timestamped directory.
 * Usage: node scripts/backupDatabase.js [--out <custom_directory>]
 */
async function backupDatabase() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const defaultDir = path.resolve(__dirname, "../backups", `backup_${timestamp}`);

  let targetDir = defaultDir;
  const outArgIdx = process.argv.indexOf("--out");
  if (outArgIdx !== -1 && process.argv[outArgIdx + 1]) {
    targetDir = path.resolve(process.argv[outArgIdx + 1]);
  }

  console.log("==================================================");
  console.log("   Verdant Academy - Database Backup Utility");
  console.log("==================================================");
  console.log(` * Backup Directory: ${targetDir}`);
  console.log(` * Timestamp:        ${new Date().toISOString()}`);
  console.log(` * Environment:      ${env.NODE_ENV}`);

  try {
    await connectDatabase();

    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(`\nFound ${collections.length} collection(s) to backup.`);

    const manifest = {
      timestamp: new Date().toISOString(),
      collections: {},
      totalDocuments: 0,
    };

    for (const col of collections) {
      const collectionName = col.name;
      // Skip system collections
      if (collectionName.startsWith("system.")) continue;

      const cursor = mongoose.connection.db.collection(collectionName).find({});
      const docs = await cursor.toArray();

      const filePath = path.join(targetDir, `${collectionName}.json`);
      fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), "utf8");

      manifest.collections[collectionName] = {
        count: docs.length,
        file: `${collectionName}.json`,
      };
      manifest.totalDocuments += docs.length;

      console.log(`  [OK] Exported '${collectionName}': ${docs.length} document(s)`);
    }

    const manifestPath = path.join(targetDir, "_backup_meta.json");
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

    console.log("\n==================================================");
    console.log("   Backup Completed Successfully!");
    console.log(` * Total Documents: ${manifest.totalDocuments}`);
    console.log(` * Target Folder:   ${targetDir}`);
    console.log("==================================================");

    return { targetDir, manifest };
  } catch (error) {
    console.error("\n[FATAL] Database backup failed:", error.message);
    process.exitCode = 1;
    throw error;
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  backupDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { backupDatabase };


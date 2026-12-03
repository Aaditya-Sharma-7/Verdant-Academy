const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const env = require("../src/config/env.config");

/**
 * Reviver function to restore MongoDB ObjectId and Date types from JSON
 */
function deserializeMongoTypes(key, value) {
  if (value && typeof value === "object") {
    // MongoDB Extended JSON v2 format: { "$oid": "..." }
    if (value.$oid) {
      return new mongoose.Types.ObjectId(value.$oid);
    }
    // MongoDB Extended JSON v2 format: { "$date": "..." }
    if (value.$date) {
      return new Date(value.$date);
    }
  }

  // Restore stringified ISO dates
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)
  ) {
    return new Date(value);
  }

  // Restore 24-hex string ObjectIds if key is _id or ends with Id
  if (
    typeof value === "string" &&
    (key === "_id" || key.endsWith("Id") || key === "actor" || key === "target" || key === "instructor" || key === "category" || key === "course" || key === "student" || key === "userId") &&
    /^[0-9a-fA-F]{24}$/.test(value)
  ) {
    return new mongoose.Types.ObjectId(value);
  }

  return value;
}

/**
 * Verdant Academy - Database Restore Utility
 * Restores MongoDB collections from a JSON backup directory.
 * Usage: node scripts/restoreDatabase.js <backup_directory> [--drop]
 */
async function restoreDatabase(backupDir, { dropFirst = false } = {}) {
  if (!backupDir) {
    console.error("[RESTORE ERROR] No backup directory specified.");
    console.error("Usage: node scripts/restoreDatabase.js <backup_directory> [--drop]");
    process.exit(1);
  }

  const resolvedDir = path.resolve(backupDir);
  if (!fs.existsSync(resolvedDir)) {
    console.error(`[RESTORE ERROR] Specified backup directory does not exist: ${resolvedDir}`);
    process.exit(1);
  }

  console.log("==================================================");
  console.log("   Verdant Academy - Database Restore Utility");
  console.log("==================================================");
  console.log(` * Source Directory: ${resolvedDir}`);
  console.log(` * Drop Existing:    ${dropFirst}`);
  console.log(` * Environment:      ${env.NODE_ENV}`);

  try {
    await connectDatabase();

    const files = fs.readdirSync(resolvedDir).filter(
      (f) => f.endsWith(".json") && f !== "_backup_meta.json"
    );

    if (files.length === 0) {
      console.warn("[RESTORE WARNING] No collection JSON files found in directory.");
      return;
    }

    console.log(`\nFound ${files.length} collection file(s) to restore.\n`);

    let totalRestored = 0;

    for (const file of files) {
      const collectionName = path.basename(file, ".json");
      const filePath = path.join(resolvedDir, file);
      const rawContent = fs.readFileSync(filePath, "utf8");

      let docs;
      try {
        docs = JSON.parse(rawContent, deserializeMongoTypes);
      } catch (parseErr) {
        console.error(`  [FAIL] Failed to parse ${file}: ${parseErr.message}`);
        continue;
      }

      if (!Array.isArray(docs) || docs.length === 0) {
        console.log(`  [SKIP] '${collectionName}' is empty or invalid.`);
        continue;
      }

      const collection = mongoose.connection.db.collection(collectionName);

      if (dropFirst) {
        try {
          await collection.drop();
          console.log(`  [DROP] Cleared existing collection '${collectionName}'.`);
        } catch (dropErr) {
          // Collection may not exist yet, ignore
        }
      }

      // Safe bulk upsert / insert
      let restoredCount = 0;
      for (const doc of docs) {
        if (doc._id) {
          await collection.replaceOne({ _id: doc._id }, doc, { upsert: true });
          restoredCount++;
        } else {
          await collection.insertOne(doc);
          restoredCount++;
        }
      }

      totalRestored += restoredCount;
      console.log(`  [OK] Restored '${collectionName}': ${restoredCount} document(s)`);
    }

    console.log("\n==================================================");
    console.log("   Database Restore Completed Successfully!");
    console.log(` * Total Documents Restored: ${totalRestored}`);
    console.log("==================================================");

    return { totalRestored };
  } catch (error) {
    console.error("\n[FATAL] Database restore failed:", error.message);
    process.exitCode = 1;
    throw error;
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const dropFirst = args.includes("--drop");
  const backupDir = args.find((a) => !a.startsWith("--"));

  restoreDatabase(backupDir, { dropFirst })
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { restoreDatabase };


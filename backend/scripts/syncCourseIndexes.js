const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const Course = require("../src/models/Course.model");

async function syncIndexes() {
  await connectDatabase();
  const indexes = await Course.collection.indexes();
  console.log("Current indexes on Course collection:");
  indexes.forEach((idx) => console.log(` - ${idx.name} (language_override: ${idx.language_override})`));

  // Find any text index with default language override
  for (const idx of indexes) {
    if (idx.textIndexVersion && idx.language_override !== "none") {
      console.log(`Dropping old text index: ${idx.name}`);
      await Course.collection.dropIndex(idx.name);
    }
  }

  console.log("Syncing updated Course indexes...");
  await Course.syncIndexes();

  const newIndexes = await Course.collection.indexes();
  console.log("Updated indexes:");
  newIndexes.forEach((idx) => console.log(` - ${idx.name} (language_override: ${idx.language_override})`));

  console.log("Course indexes successfully synchronized!");
  await disconnectDatabase();
}

syncIndexes().catch((err) => {
  console.error("Index sync error:", err);
  process.exit(1);
});

const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const env = require("../src/config/env.config");

/**
 * Idempotent Admin Seed Script
 * - Creates default Admin user if none exists with ADMIN_EMAIL
 * - If Admin already exists, logs and skips WITHOUT modifying password or data
 * - Never prints or leaks password or sensitive credentials
 */
async function seedAdmin() {
  const adminEmail = (env.ADMIN_EMAIL || "aaditya1122@gamil.com").toLowerCase().trim();
  const adminName = env.ADMIN_NAME || "Aaditya";
  const adminPassword = env.ADMIN_PASSWORD;

  if (!adminPassword) {
    console.error("[SEED ADMIN FATAL] ADMIN_PASSWORD environment variable is not defined.");
    process.exit(1);
  }

  console.log("==================================================");
  console.log("   Verdant Academy - Admin Seeding Utility");
  console.log("==================================================");
  console.log(` * Target Email: ${adminEmail}`);
  console.log(` * Target Role:  admin`);

  try {
    await connectDatabase();

    const existingUser = await User.findOne({ email: adminEmail });

    if (existingUser) {
      if (existingUser.role === "admin") {
        if (!existingUser.isEmailVerified) {
          existingUser.isEmailVerified = true;
          existingUser.emailVerifiedAt = existingUser.emailVerifiedAt || new Date();
          await existingUser.save();
        }
        console.log(`[SEED ADMIN] Admin account already exists for "${adminEmail}".`);
        console.log("[SEED ADMIN] Skipping creation. Existing Admin password was NOT modified (idempotent).");
      } else {
        console.warn(
          `[SEED ADMIN WARNING] User with email "${adminEmail}" exists with role "${existingUser.role}". Skipping to prevent conflicts.`
        );
      }
      return existingUser;
    }

    const newAdmin = await User.create({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: "admin",
      status: "active",
      mustChangePassword: false,
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    });

    console.log(`[SEED ADMIN] Admin account created successfully for "${newAdmin.email}".`);
    console.log(`[SEED ADMIN] Role: ${newAdmin.role} | Status: ${newAdmin.status}`);
    return newAdmin;
  } catch (error) {
    console.error("[SEED ADMIN ERROR] Failed to seed admin:", error.message);
    throw error;
  } finally {
    await disconnectDatabase();
  }
}

// Execute if run directly from CLI
if (require.main === module) {
  seedAdmin()
    .then(() => {
      console.log("[SEED ADMIN] Completed successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("[SEED ADMIN FATAL]", err.message);
      process.exit(1);
    });
}

module.exports = seedAdmin;


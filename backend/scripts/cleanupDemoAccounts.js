const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Session = require("../src/models/Session.model");
const authService = require("../src/modules/auth/auth.service");
const { comparePassword } = require("../src/utils/password");
const { USER_ROLES, ACCOUNT_STATUS } = require("../src/config/constants.config");
const env = require("../src/config/env.config");

/**
 * Verdant Academy - Complete Demo Account Cleanup & Main Admin Setup
 */
async function cleanupDemoAccountsAndSetupAdmin() {
  console.log("==================================================");
  console.log("   Verdant Academy - Account Cleanup & Admin Setup");
  console.log("==================================================");
  console.log(` * Environment:      ${env.NODE_ENV}`);
  console.log(` * Target Main Admin: aaditya1122@gamil.com`);

  try {
    await connectDatabase();

    const dbName = mongoose.connection.name || mongoose.connection.db?.databaseName;
    const dbHost = mongoose.connection.host;
    console.log(` * Connected DB:     ${dbName} on ${dbHost}`);

    // Safety guard: ensure we are in development environment
    if (env.isProduction) {
      throw new Error("ABORTED: This cleanup script must NEVER be run in a production environment!");
    }

    // 1. Target Main Admin Credentials
    const targetAdminEmail = "aaditya1122@gamil.com"; // EXACT spelling requested
    const targetAdminName = "Aaditya";
    const targetAdminPassword = "asdf1234";

    // 2. Query all existing users in the database
    const allUsers = await User.find({});
    console.log(`\nFound ${allUsers.length} total user(s) in database before cleanup:`);
    allUsers.forEach((u) => {
      console.log(`  - [${u.role}] ${u.email} (${u.name}) - Status: ${u.status} (ID: ${u._id})`);
    });

    // 3. Identify demo/test accounts to remove:
    // Any account with @verdantacademy.com or previous dev admin accounts
    const demoEmailsToRemove = [
      "admin@verdantacademy.com",
      "student@verdantacademy.com",
      "instructor@verdantacademy.com",
      "aadityabangar2003@gmail.com", // Previous temporary admin account
      "cat.student@verdantacademy.com",
      "cat.instructor@verdantacademy.com",
      "course.student@verdantacademy.com",
      "instructor.a@verdantacademy.com",
      "instructor.b@verdantacademy.com",
      "phase4.student@verdantacademy.com",
      "phase4.existing.instructor@verdantacademy.com",
      "phase11.student@verdantacademy.com",
    ];

    // Find all users matching known demo emails or ending in @verdantacademy.com (excluding target admin)
    const usersToDelete = allUsers.filter((u) => {
      const email = u.email.toLowerCase();
      if (email === targetAdminEmail) return false;
      return demoEmailsToRemove.includes(email) || email.endsWith("@verdantacademy.com");
    });

    console.log(`\nIdentified ${usersToDelete.length} demo/test account(s) to remove:`);
    const userIdsToDelete = [];
    for (const u of usersToDelete) {
      console.log(`  [REMOVE] ${u.email} (${u.role}) - ID: ${u._id}`);
      userIdsToDelete.push(u._id);
    }

    // Delete demo users
    if (userIdsToDelete.length > 0) {
      const deleteResult = await User.deleteMany({ _id: { $in: userIdsToDelete } });
      console.log(`  -> Successfully deleted ${deleteResult.deletedCount} demo user(s).`);

      // Clean up orphaned sessions for deleted accounts
      const sessionDeleteResult = await Session.deleteMany({ userId: { $in: userIdsToDelete } });
      console.log(`  -> Removed ${sessionDeleteResult.deletedCount} associated session(s).`);
    }

    // 4. Create or update the Main Admin Account (aaditya1122@gamil.com)
    let mainAdmin = await User.findOne({ email: targetAdminEmail });
    if (mainAdmin) {
      console.log(`\nMain Admin "${targetAdminEmail}" already exists. Updating credentials...`);
      mainAdmin.name = targetAdminName;
      mainAdmin.password = targetAdminPassword; // Will be hashed by pre-save hook
      mainAdmin.role = USER_ROLES.ADMIN;
      mainAdmin.status = ACCOUNT_STATUS.ACTIVE;
      mainAdmin.mustChangePassword = false;
      await mainAdmin.save();
      console.log(`  -> Updated existing Admin account.`);
    } else {
      console.log(`\nCreating Main Admin "${targetAdminEmail}"...`);
      mainAdmin = await User.create({
        name: targetAdminName,
        email: targetAdminEmail,
        password: targetAdminPassword, // Hashed automatically by pre-save hook
        role: USER_ROLES.ADMIN,
        status: ACCOUNT_STATUS.ACTIVE,
        mustChangePassword: false,
      });
      console.log(`  -> Created Main Admin account successfully.`);
    }

    // 5. Database Verification
    console.log("\n--- Verification Checks ---");
    const adminCount = await User.countDocuments({ role: USER_ROLES.ADMIN });
    console.log(` * Admin accounts remaining: ${adminCount} (Target: exactly 1)`);
    if (adminCount !== 1) {
      throw new Error(`Expected exactly 1 admin account, but found ${adminCount}`);
    }

    const fetchedAdmin = await User.findOne({ email: targetAdminEmail }).select("+password");
    console.log(` * Main Admin Name:     ${fetchedAdmin.name}`);
    console.log(` * Main Admin Email:    ${fetchedAdmin.email}`);
    console.log(` * Main Admin Role:     ${fetchedAdmin.role}`);
    console.log(` * Main Admin Status:   ${fetchedAdmin.status}`);

    const isHashed = fetchedAdmin.password.startsWith("$2");
    console.log(` * Password is hashed:  ${isHashed}`);
    if (!isHashed) {
      throw new Error("Password was NOT hashed by bcrypt!");
    }

    const passwordMatches = await comparePassword(targetAdminPassword, fetchedAdmin.password);
    console.log(` * Password verifies:   ${passwordMatches}`);
    if (!passwordMatches) {
      throw new Error("Password verification failed against bcrypt hash!");
    }

    // 6. Test login using authService.login
    const loginResult = await authService.login({
      email: targetAdminEmail,
      password: targetAdminPassword,
      expectedRole: USER_ROLES.ADMIN,
    });
    console.log(` * Admin Login Test:    SUCCESS (issued session token, user role: ${loginResult.user.role})`);

    const remainingUsers = await User.find({});
    console.log(`\nRemaining users in database after cleanup (${remainingUsers.length} total):`);
    remainingUsers.forEach((u) => {
      console.log(`  - [${u.role}] ${u.email} (${u.name}) - Status: ${u.status}`);
    });

    console.log("\n==================================================");
    console.log("   Database Demo Cleanup & Admin Setup Complete!");
    console.log("==================================================");

    return {
      dbName,
      demoAccountsRemoved: usersToDelete.length,
      adminAccountsRemaining: adminCount,
      mainAdmin: {
        name: fetchedAdmin.name,
        email: fetchedAdmin.email,
        role: fetchedAdmin.role,
        status: fetchedAdmin.status,
      },
      loginVerified: true,
    };
  } catch (err) {
    console.error("[FATAL] Cleanup failed:", err.message);
    throw err;
  } finally {
    await disconnectDatabase();
  }
}

if (require.main === module) {
  cleanupDemoAccountsAndSetupAdmin()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { cleanupDemoAccountsAndSetupAdmin };


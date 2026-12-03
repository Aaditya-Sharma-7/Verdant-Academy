/**
 * MongoDB / Mongoose Configuration Options
 */
const dbConfig = {
  autoIndex: process.env.NODE_ENV !== "production",
  serverSelectionTimeoutMS: 5000,
  maxPoolSize: 10,
  socketTimeoutMS: 45000,
};

module.exports = dbConfig;


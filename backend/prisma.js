const { PrismaClient } = require('@prisma/client');
const { PrismaPg }     = require('@prisma/adapter-pg');
const { Pool }         = require('pg');
 
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
    checkServerIdentity: () => undefined, // skip certificate chain validation
  },
});
 
const adapter = new PrismaPg(pool);
 
const prisma = new PrismaClient({
  adapter,
  log: ['error', 'warn'],
});
 
module.exports = prisma;
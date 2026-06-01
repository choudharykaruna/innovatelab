const { PrismaClient } = require('@prisma/client');
const { PrismaPg }     = require('@prisma/adapter-pg');
const { Pool }         = require('pg');
 
// Uses pooler URL (IPv4, port 6543) — for all runtime queries
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
 
const adapter = new PrismaPg(pool);
 
const prisma = new PrismaClient({
  adapter,
  log: ['error', 'warn'],
});
 
module.exports = prisma;
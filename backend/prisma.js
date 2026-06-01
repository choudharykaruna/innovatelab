const { PrismaClient } = require('@prisma/client');
const { PrismaPg }     = require('@prisma/adapter-pg');
const { Pool }         = require('pg');

const pool = new Pool({
  host:     'db.lcvnfislbsqtkazmotki.supabase.co',
  port:     5432,
  database: 'postgres',
  user:     'postgres',
  password: process.env.DB_PASSWORD,
  ssl:      { rejectUnauthorized: false },
  family:   4,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
  log: ['error', 'warn'],
});

module.exports = prisma;
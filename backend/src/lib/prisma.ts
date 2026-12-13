import dns from 'dns';
import { PrismaClient } from '@prisma/client';
import { assertTestDatabaseSafety } from './test-db-guard';

if (typeof dns.setDefaultResultOrder === 'function') {
    dns.setDefaultResultOrder('ipv4first');
}

if (process.env.VITEST === 'true') {
    assertTestDatabaseSafety(process.env, { requireActiveMatch: true });
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error'] : [],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;

import { describe, expect, it, vi } from 'vitest';
import { assertTestDatabaseSafety, stripDatabaseQueryParams } from '../../src/lib/test-db-guard';

describe('Test Database Safety Guard', () => {
  const TEST_DB = 'postgresql://user:pass@test-host.neon.tech/testdb?sslmode=require';
  const PROD_DB = 'postgresql://user:pass@prod-host.neon.tech/neondb?sslmode=require';
  const TEST_DB_HOST = 'test-host.neon.tech';

  it('strips query parameters consistently', () => {
    expect(stripDatabaseQueryParams(TEST_DB)).toBe('postgresql://user:pass@test-host.neon.tech/testdb');
  });

  it('throws when DATABASE_URL_TEST or TEST_DB_CONFIRM is missing', () => {
    expect(() =>
      assertTestDatabaseSafety({ DATABASE_URL: PROD_DB, TEST_DB_CONFIRM: 'yes-reset-this-db' }),
    ).toThrow(/DATABASE_URL_TEST is unset/);

    expect(() =>
      assertTestDatabaseSafety({ DATABASE_URL: PROD_DB, DATABASE_URL_TEST: TEST_DB }),
    ).toThrow(/TEST_DB_CONFIRM must be set/);
  });

  it('prevents global setup when DATABASE_URL_TEST matches live DATABASE_URL', () => {
    expect(() =>
      assertTestDatabaseSafety({
        DATABASE_URL: PROD_DB,
        DATABASE_URL_TEST: 'postgresql://user:pass@prod-host.neon.tech/neondb?channel_binding=require',
        TEST_DB_HOST: 'prod-host.neon.tech',
        TEST_DB_CONFIRM: 'yes-reset-this-db',
      }),
    ).toThrow(/matches DATABASE_URL/);
  });

  it('requires active DATABASE_URL and DATABASE_URL_UNPOOLED to match DATABASE_URL_TEST in worker mode', () => {
    expect(() =>
      assertTestDatabaseSafety(
        {
          DATABASE_URL: PROD_DB,
          DATABASE_URL_TEST: TEST_DB,
          TEST_DB_HOST,
          TEST_DB_CONFIRM: 'yes-reset-this-db',
        },
        { requireActiveMatch: true },
      ),
    ).toThrow(/active DATABASE_URL does not match DATABASE_URL_TEST/);

    expect(() =>
      assertTestDatabaseSafety(
        {
          DATABASE_URL: TEST_DB,
          DATABASE_URL_UNPOOLED: PROD_DB,
          DATABASE_URL_TEST: TEST_DB,
          TEST_DB_HOST,
          TEST_DB_CONFIRM: 'yes-reset-this-db',
        },
        { requireActiveMatch: true },
      ),
    ).toThrow(/active DATABASE_URL_UNPOOLED does not match DATABASE_URL_TEST/);

    expect(() =>
      assertTestDatabaseSafety(
        {
          DATABASE_URL: TEST_DB,
          DATABASE_URL_UNPOOLED: 'postgresql://user:pass@test-host.neon.tech/testdb',
          DATABASE_URL_TEST: TEST_DB,
          TEST_DB_HOST,
          TEST_DB_CONFIRM: 'yes-reset-this-db',
        },
        { requireActiveMatch: true },
      ),
    ).not.toThrow();
  });

  it('requires a direct Neon endpoint pin for reset and worker access', () => {
    const base = { DATABASE_URL_TEST: TEST_DB, TEST_DB_CONFIRM: 'yes-reset-this-db' };
    expect(() => assertTestDatabaseSafety(base)).toThrow(/TEST_DB_HOST/);
    expect(() => assertTestDatabaseSafety({ ...base, TEST_DB_HOST: 'wrong.neon.tech' })).toThrow(/TEST_DB_HOST/);
    expect(() => assertTestDatabaseSafety({ ...base, DATABASE_URL_TEST: TEST_DB.replace('test-host.', 'test-host-pooler.'), TEST_DB_HOST: 'test-host-pooler.neon.tech' })).toThrow(/TEST_DB_HOST/);
    expect(() => assertTestDatabaseSafety({ ...base, DATABASE_URL: TEST_DB }, { requireActiveMatch: true })).toThrow(/TEST_DB_HOST/);
  });

  it('rejects pooled aliases and different credentials for the same Neon endpoint', () => {
    expect(() => assertTestDatabaseSafety({
      DATABASE_URL_TEST: TEST_DB,
      TEST_DB_HOST,
      DATABASE_URL: 'postgresql://other:secret@test-host-pooler.neon.tech/otherdb',
      TEST_DB_CONFIRM: 'yes-reset-this-db',
    })).toThrow(/matches DATABASE_URL/);
  });

  it('rejects trailing-dot hosts on the test and both active endpoints', () => {
    const base = { DATABASE_URL_TEST: TEST_DB, TEST_DB_HOST, TEST_DB_CONFIRM: 'yes-reset-this-db' };
    const dottedTest = TEST_DB.replace('test-host.neon.tech/', 'test-host.neon.tech./');
    expect(() => assertTestDatabaseSafety({ ...base, DATABASE_URL_TEST: dottedTest })).toThrow(/invalid PostgreSQL/);
    expect(() => assertTestDatabaseSafety({ ...base, DATABASE_URL_TEST: dottedTest, DATABASE_URL: dottedTest, TEST_DB_HOST: 'test-host.neon.tech.' }, { requireActiveMatch: true })).toThrow(/invalid PostgreSQL/);
    for (const key of ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'] as const) {
      for (const host of ['test-host.neon.tech.', 'test-host-pooler.neon.tech.']) {
        expect(() => assertTestDatabaseSafety({ ...base, [key]: `postgresql://other:secret@${host}/otherdb` })).toThrow(/invalid PostgreSQL/);
      }
    }
  });

  it('rejects malformed targets and preserves local separate databases', () => {
    expect(() => assertTestDatabaseSafety({ DATABASE_URL_TEST: 'invalid', TEST_DB_CONFIRM: 'yes-reset-this-db' })).toThrow(/invalid PostgreSQL/);
    expect(() => assertTestDatabaseSafety({
      DATABASE_URL: 'postgresql://u:p@localhost/dev',
      DATABASE_URL_TEST: 'postgresql://u:p@localhost/test',
      TEST_DB_CONFIRM: 'yes-reset-this-db',
    })).not.toThrow();
    expect(() => assertTestDatabaseSafety({
      DATABASE_URL: 'postgresql://admin:other@localhost:5432/same%64b',
      DATABASE_URL_TEST: 'postgres://test:secret@localhost/samedb',
      TEST_DB_CONFIRM: 'yes-reset-this-db',
    })).toThrow(/matches DATABASE_URL/);
  });

  it('blocks prisma module initialization inside Vitest unless isolated test DB is active', async () => {
    vi.resetModules();
    const prevTest = process.env.DATABASE_URL_TEST;
    const prevConfirm = process.env.TEST_DB_CONFIRM;
    // Keep the key present so Prisma's dotenv loader cannot refill it from a developer's .env.
    process.env.DATABASE_URL_TEST = '';
    delete process.env.TEST_DB_CONFIRM;

    try {
      await expect(import('../../src/lib/prisma')).rejects.toThrow(/DATABASE_URL_TEST is unset/);
    } finally {
      if (prevTest !== undefined) process.env.DATABASE_URL_TEST = prevTest;
      else delete process.env.DATABASE_URL_TEST;
      if (prevConfirm !== undefined) process.env.TEST_DB_CONFIRM = prevConfirm;
      vi.resetModules();
    }
  });
});

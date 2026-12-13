import { describe, expect, it, vi } from 'vitest';
import { assertTestDatabaseSafety, stripDatabaseQueryParams } from '../../src/lib/test-db-guard';

describe('Test Database Safety Guard', () => {
  const TEST_DB = 'postgresql://user:pass@test-host.neon.tech/testdb?sslmode=require';
  const PROD_DB = 'postgresql://user:pass@prod-host.neon.tech/neondb?sslmode=require';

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
          TEST_DB_CONFIRM: 'yes-reset-this-db',
        },
        { requireActiveMatch: true },
      ),
    ).not.toThrow();
  });

  it('blocks prisma module initialization inside Vitest unless isolated test DB is active', async () => {
    vi.resetModules();
    const prevTest = process.env.DATABASE_URL_TEST;
    const prevConfirm = process.env.TEST_DB_CONFIRM;
    delete process.env.DATABASE_URL_TEST;
    delete process.env.TEST_DB_CONFIRM;

    try {
      await expect(import('../../src/lib/prisma')).rejects.toThrow(/DATABASE_URL_TEST is unset/);
    } finally {
      if (prevTest !== undefined) process.env.DATABASE_URL_TEST = prevTest;
      if (prevConfirm !== undefined) process.env.TEST_DB_CONFIRM = prevConfirm;
      vi.resetModules();
    }
  });
});

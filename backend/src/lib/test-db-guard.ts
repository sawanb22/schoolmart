/**
 * Strips query parameters from a Postgres connection URL so safety comparisons
 * detect matching databases even when pooling/SSL query flags differ.
 */
export function stripDatabaseQueryParams(urlStr: string): string {
  try {
    const u = new URL(urlStr);
    return `${u.protocol}//${u.username}:${u.password}@${u.host}${u.pathname}`;
  } catch {
    return (urlStr || '').split('?')[0];
  }
}

function parseDatabaseUrl(value: string): URL {
  try {
    const parsed = new URL(value.trim());
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname || parsed.hostname.endsWith('.') || !parsed.pathname || parsed.pathname === '/') {
      throw new Error('invalid');
    }
    decodeURIComponent(parsed.pathname);
    return parsed;
  } catch {
    throw new Error('Safety guard: invalid PostgreSQL database URL.');
  }
}

function neonEndpoint(host: string): string {
  return host.toLowerCase().replace(/-pooler(?=\.)/, '');
}

export interface TestDatabaseSafetyOptions {
  /**
   * When true, requires active `DATABASE_URL` (and `DATABASE_URL_UNPOOLED` if set)
   * to point to `DATABASE_URL_TEST` before any test query or table reset can run.
   */
  requireActiveMatch?: boolean;
}

/**
 * Prevents automated tests or table-reset helpers from ever connecting to or
 * mutating a live/development database (`production` or `updates-dev`).
 */
export function assertTestDatabaseSafety(
  env: NodeJS.ProcessEnv = process.env,
  options: TestDatabaseSafetyOptions = {},
): void {
  const testUrl = env.DATABASE_URL_TEST;
  if (!testUrl || testUrl.trim() === '') {
    throw new Error('Safety guard: DATABASE_URL_TEST is unset or empty.');
  }

  if (env.TEST_DB_CONFIRM !== 'yes-reset-this-db') {
    throw new Error('Safety guard: TEST_DB_CONFIRM must be set to "yes-reset-this-db".');
  }

  const cleanTest = stripDatabaseQueryParams(testUrl.trim());
  const parsedTest = parseDatabaseUrl(testUrl);
  const testHost = parsedTest.hostname.toLowerCase();
  const isNeon = testHost.endsWith('.neon.tech');
  if (isNeon) {
    const pin = env.TEST_DB_HOST?.trim().toLowerCase();
    if (!pin || pin !== testHost || testHost !== neonEndpoint(testHost)) {
      throw new Error('Safety guard: TEST_DB_HOST must match the direct Neon test endpoint.');
    }
  }
  const activeUrl = env.DATABASE_URL;
  const activeUnpooledUrl = env.DATABASE_URL_UNPOOLED;

  if (options.requireActiveMatch) {
    if (!activeUrl || stripDatabaseQueryParams(activeUrl.trim()) !== cleanTest) {
      throw new Error(
        'Safety guard: active DATABASE_URL does not match DATABASE_URL_TEST! Refusing to run tests against non-test database.',
      );
    }
    if (activeUnpooledUrl && stripDatabaseQueryParams(activeUnpooledUrl.trim()) !== cleanTest) {
      throw new Error(
        'Safety guard: active DATABASE_URL_UNPOOLED does not match DATABASE_URL_TEST! Refusing to run tests against non-test database.',
      );
    }
    return;
  }

  for (const [name, active] of [['DATABASE_URL', activeUrl], ['DATABASE_URL_UNPOOLED', activeUnpooledUrl]] as const) {
    if (!active) continue;
    const parsedActive = parseDatabaseUrl(active);
    const sameNeonEndpoint = isNeon && neonEndpoint(parsedActive.hostname) === neonEndpoint(testHost);
    const sameDatabase = parsedActive.hostname.toLowerCase() === testHost
      && (parsedActive.port || '5432') === (parsedTest.port || '5432')
      && decodeURIComponent(parsedActive.pathname) === decodeURIComponent(parsedTest.pathname);
    if (sameNeonEndpoint || sameDatabase) {
      throw new Error(`Safety guard: DATABASE_URL_TEST matches ${name} endpoint.`);
    }
  }

  if (activeUrl && stripDatabaseQueryParams(activeUrl.trim()) === cleanTest) {
    throw new Error(
      'Safety guard: DATABASE_URL_TEST matches DATABASE_URL! Refusing to run tests against dev database.',
    );
  }

  if (activeUnpooledUrl && stripDatabaseQueryParams(activeUnpooledUrl.trim()) === cleanTest) {
    throw new Error(
      'Safety guard: DATABASE_URL_TEST matches DATABASE_URL_UNPOOLED! Refusing to run tests against dev database.',
    );
  }
}

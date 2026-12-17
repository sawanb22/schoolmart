import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

it('keeps the independently deployed frontend search types aligned with the API', () => {
  const read = (file: string) => readFileSync(resolve(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
  expect(read('../../../frontend/src/api/solutions-search.types.ts')).toBe(
    read('../../src/services/solutions-finder/types/solutions-search.types.ts'),
  );
});

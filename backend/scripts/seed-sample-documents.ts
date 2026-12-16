import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  assertSampleDocumentSeedAllowed,
  seedSampleDocuments,
} from '../src/services/sample-documents';

async function main() {
  assertSampleDocumentSeedAllowed(process.env);
  const prisma = new PrismaClient();
  try {
    const result = await seedSampleDocuments(prisma);
    console.log(
      `Sample documents seeded: ${result.copiedFiles} file(s) copied, ` +
      `${result.createdItems} item(s) created, ${result.existingItems} existing item(s) preserved ` +
      `on pages: ${result.pages.join(', ')}.`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

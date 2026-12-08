ALTER TABLE "blogpost"
  ADD COLUMN "seoTitle" TEXT,
  ADD COLUMN "seoDescription" TEXT,
  ADD COLUMN "ogImage" TEXT,
  ADD COLUMN "noindex" BOOLEAN NOT NULL DEFAULT false;

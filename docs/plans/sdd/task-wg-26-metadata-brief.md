# #27 • Page metadata from structured CMS content

Base 911ff57. Scope frontend/src/hooks/usePageSeo.ts and tests, frontend/src/components/cms/GenericPageRenderer.tsx metadata call only, backend/src/services/wondergarten-documents.ts and backend/tests/lib/wondergarten-documents.test.ts. No live data or AGY edits.

On Wondergarten only, use saved wondergartenHome.hero.heading.title and subtitle, first nonempty heroSlides media src then heroMedia.src. Ignore hidden hero. On /design-planning use kindergartenLayout.hero.headlineLine1 and headlineAccentWord joined, subtitle and image. Explicit seoTitle/seoDescription/ogImage take precedence. Preserve legacy, canonical, preview, noindex and main behavior. Check CMS edits, escapes, hidden sections, overrides and site isolation on both sides. Keep frontend and backend independently buildable. Use mocked tests only. Record evidence and gaps.

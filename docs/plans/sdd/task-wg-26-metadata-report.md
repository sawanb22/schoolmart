## #27 Wondergarten metadata and saved preview

Based on 911ff57. The public renderer and the server document derive metadata from the homepage or Design & Planning hero. Explicit CMS fields win. The saved preview renders the Wondergarten body inside the editor and suppresses public SEO output.

- 26 mocked backend tests passed for documents, sitemap, routing and navigation. Backend types passed.
- 49 focused frontend tests passed across runs. The editor conflict test exceeded 15 seconds under concurrent load and passed with one worker at the same timeout. Scoped lint passed on the hook, page manager and changed tests.
- Production build passed at 136.57 KB gzip against 170 KB. Chromium used intercepted requests for the home, overridden noindex home and design page. Checked canonical URLs without campaign parameters, titles, descriptions, social images, structured data and page errors.
- No connected database, real CMS saves, DNS or deployment. Recheck with #9 and #10 UI after handoff. Keep #27 open for remaining templates, room resolution and publication checks.

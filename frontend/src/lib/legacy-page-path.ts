// Only old CMS links need disambiguation. Fixed Schoolmart routes keep their addresses.
// The document redirect tests check this list against App and both hosting configs.
export const fixedSchoolmartRoutes = new Set([
  'about-us', 'admin', 'ai-digital-design-supply', 'ai-ml', 'ai-stations',
  'ar-vr-experiences', 'ar-vr-learning', 'assessment-system', 'blog', 'blogs',
  'campus-automation', 'campus-design', 'campus-design-execution', 'campus-furniture-design', 'campus-master-planning',
  'campus-sale', 'cart', 'catalogues', 'classifieds', 'collaboration-spaces',
  'colleges-universities-for-sale', 'contact-us', 'digital-transformation', 'faq', 'find-solutions',
  'furniture', 'furniture-design-supply', 'guides', 'home', 'innovation-centers', 'innovation-centres',
  'job-openings', 'kindergarten-preview', 'lab-products', 'labs', 'libraries',
  'library-management', 'library-products', 'lms', 'login', 'lookbook',
  'my-account', 'new-environments', 'partner-with-colleges', 'partnership', 'product-catalog',
  'register', 'registration', 'request-quote', 'science-tech-labs', 'services',
  'shop', 'smart-classrooms', 'solutions', 'sports-design-execution', 'sports-infra',
  'sports-infrastructure', 'sports-products', 'tech-infra', 'wishlist',
]);

export function legacyPagePath(slug: string) {
  return fixedSchoolmartRoutes.has(slug.toLowerCase()) ? '/articles/' + slug : '/' + slug;
}

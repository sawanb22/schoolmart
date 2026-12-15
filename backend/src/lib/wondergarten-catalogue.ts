export const FACETS = ['ageGroups', 'productTypes', 'materials', 'rooms', 'learningPurposes'] as const;
type Facet = (typeof FACETS)[number];
type Filters = Record<Facet, string[]>;
type Product = { specifications: string | null; category?: { name: string } | null };
const aliases: Record<Facet, string[]> = {
  ageGroups: ['ageGroups', 'ageGroup', 'age group'],
  productTypes: ['productTypes', 'productType', 'product type'],
  materials: ['materials', 'material'],
  rooms: ['rooms', 'room'],
  learningPurposes: ['learningPurposes', 'learningPurpose', 'learning purpose'],
};
export function parseCatalogueFilters(query: Record<string, unknown>): Filters {
  return Object.fromEntries(
    FACETS.map((key) => {
      const raw = Array.isArray(query[key]) ? (query[key] as unknown[]) : [query[key]];
      return [
        key,
        [
          ...new Set(
            raw
              .filter((item): item is string => typeof item === 'string')
              .map((item) => item.trim().slice(0, 100))
              .filter(Boolean),
          ),
        ].slice(0, 20),
      ];
    }),
  ) as Filters;
}
function productFacets(product: Product): Filters {
  let data: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(product.specifications || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed;
  } catch {
    /* legacy free text */
  }
  return Object.fromEntries(
    FACETS.map((key) => {
      const entry = Object.entries(data).find(([field]) =>
        aliases[key].some((alias) => alias.toLowerCase() === field.toLowerCase()),
      );
      let value = entry?.[1];
      if (key === 'productTypes' && (value === undefined || value === null || value === ''))
        value = product.category?.name;
      const values = Array.isArray(value) ? value : [value];
      return [
        key,
        values
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean),
      ];
    }),
  ) as Filters;
}
export function filterCatalogue<T extends Product>(
  products: T[],
  filters: Filters,
  page: number,
  limit: number,
) {
  const facets = Object.fromEntries(FACETS.map((key) => [key, new Set<string>()])) as Record<
    Facet,
    Set<string>
  >;
  const matched: T[] = [];
  for (const product of products) {
    const values = productFacets(product);
    for (const facet of FACETS) for (const value of values[facet]) facets[facet].add(value);
    if (
      FACETS.every(
        (key) =>
          !filters[key].length ||
          filters[key].some((filter) =>
            values[key].some((value) => value.toLowerCase() === filter.toLowerCase()),
          ),
      )
    )
      matched.push(product);
  }
  return {
    products: matched.slice((page - 1) * limit, page * limit),
    total: matched.length,
    page,
    totalPages: Math.max(1, Math.ceil(matched.length / limit)),
    facets: Object.fromEntries(
      FACETS.map((key) => [key, [...facets[key]].sort((a, b) => a.localeCompare(b))]),
    ) as Filters,
  };
}

import { categories } from './categories';

const BIODIVERSITY_PAGES = new Set(['map', 'analysis', 'database']);
const BASELINE_PAGES = new Set(['map', 'database', 'questionnaire']);

// Human-readable slugs keep category and subcategory routes stable and shareable.
export function slugifyPathPart(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildWorkspacePath(category, subcategory, page) {
  const basePath = `/${slugifyPathPart(category.id)}/${slugifyPathPart(subcategory)}`;
  return page ? `${basePath}/${slugifyPathPart(page)}` : basePath;
}

function decodePathSegments(pathname) {
  return pathname.split('/').filter(Boolean).map(segment => {
    try {
      return decodeURIComponent(segment).toLocaleLowerCase();
    } catch {
      return segment.toLocaleLowerCase();
    }
  });
}

function notFoundRoute() {
  return { type: 'not-found' };
}

export function resolveAppRoute(pathname) {
  const segments = decodePathSegments(pathname);
  if (!segments.length) return { type: 'home' };

  const category = categories.find(item => slugifyPathPart(item.id) === segments[0]);
  if (!category) return notFoundRoute();

  const subcategorySlug = segments[1];
  const subcategory = category.subcategories.find(item => slugifyPathPart(item) === subcategorySlug);
  if (!subcategory) return notFoundRoute();

  const page = segments[2] || 'map';
  if (category.id === 'biodiversity') {
    return BIODIVERSITY_PAGES.has(page)
      ? { type: 'biodiversity', category, subcategory, page }
      : notFoundRoute();
  }

  if (category.id === 'value-chain' && subcategory === 'Tea Small holder Baseline') {
    return BASELINE_PAGES.has(page)
      ? { type: 'baseline', category, subcategory, page }
      : notFoundRoute();
  }

  return { type: 'placeholder', category, subcategory };
}

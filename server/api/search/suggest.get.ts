/**
 * GET /api/search/suggest?q=&locale=: up to six published pages for what a visitor has typed, for the suggestions under
 * search fields (public/spillway-suggest.js). Read as a visitor, so drafts never show.
 */
import { visitor } from '../../utils/spillway';

export default defineEventHandler(async (event) => {
  const { q, locale } = getQuery(event);
  const text = typeof q === 'string' ? q.slice(0, 100) : '';
  try {
    const found = await visitor.suggest(text, typeof locale === 'string' && locale ? { locale } : {});
    setResponseHeader(event, 'cache-control', 'public, max-age=60');
    return found;
  } catch {
    return { q: text, items: [] };
  }
});

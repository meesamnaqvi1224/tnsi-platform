// Environment configuration
export { apiVersion, dataset, projectId, sanityConfigured, readToken } from './env';

// Client & fetch utilities
export { client } from './lib/client';
export { urlForImage } from './lib/image';
export {
  ARTICLE_MIN_BODY_CHARS,
  ARTICLES_QUERY,
  ARTICLE_BY_SLUG_QUERY,
  PROGRAMS_QUERY,
  ARTICLE_SLUGS_QUERY,
  ARTICLE_SITEMAP_QUERY,
  ASSESSMENT_BY_SLUG_QUERY,
  ARTICLES_LIST_API_QUERY,
  ARTICLE_API_BY_SLUG_QUERY,
  POWER_DROPS_LIST_API_QUERY,
  POWER_DROP_API_BY_SLUG_QUERY,
  RETURN_PATH_CONTENT_QUERY,
  APP_SALES_PAGE_QUERY,
  GUIDED_EXERCISE_BY_SLUG_QUERY,
  HET_POWER_DROPS_QUERY,
  HET_SOMATIC_CARDS_QUERY,
  CHECKIN_FOLLOW_UP_ITEMS_QUERY,
} from './lib/queries';

// Schema
export { schemaTypes } from './schema';
export { article } from './schema/documents/article';
export { program } from './schema/documents/program';
export { module } from './schema/documents/module';
export { lesson } from './schema/documents/lesson';
export { practice } from './schema/documents/practice';
export { assessment } from './schema/documents/assessment';
export { powerDrop } from './schema/documents/powerDrop';
export { returnPathContent, RETURN_PATH_CONTENT_ID } from './schema/documents/returnPathContent';
export { appSalesPage, APP_SALES_PAGE_ID } from './schema/documents/appSalesPage';
export { guidedExercise } from './schema/documents/guidedExercise';
export { author } from './schema/documents/author';
export { category } from './schema/documents/category';
export { blockContent } from './schema/objects/blockContent';
export { seo } from './schema/objects/seo';

// Studio structure
export { structure } from './structure';

export const VERSION = '0.0.0';

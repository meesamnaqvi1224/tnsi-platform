import type { SchemaTypeDefinition } from 'sanity';
import { seo } from './objects/seo';
import { blockContent } from './objects/blockContent';
import { author } from './documents/author';
import { category } from './documents/category';
import { article } from './documents/article';
import { program } from './documents/program';
import { module } from './documents/module';
import { lesson } from './documents/lesson';
import { practice } from './documents/practice';
import { assessment } from './documents/assessment';
import { powerDrop } from './documents/powerDrop';
import { returnPathContent } from './documents/returnPathContent';
import { appSalesPage } from './documents/appSalesPage';
import { guidedExercise, reflectionScreen } from './documents/guidedExercise';
import { somaticSeries } from './documents/somaticSeries';
import { somaticCard } from './documents/somaticCard';

export const schemaTypes: SchemaTypeDefinition[] = [
  // documents
  article,
  program,
  module,
  lesson,
  practice,
  assessment,
  powerDrop,
  returnPathContent,
  appSalesPage,
  guidedExercise,
  reflectionScreen,
  somaticSeries,
  somaticCard,
  author,
  category,
  // objects
  blockContent,
  seo,
];

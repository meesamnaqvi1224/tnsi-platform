import { groq } from 'next-sanity';

const imageProjection = `{ "url": asset->url, "alt": alt }`;

/**
 * An article is only published to the site once it has a real body. Documents
 * with an empty or near-empty body (headline and byline only) are placeholders:
 * they must not be listed, indexed or served as complete articles. The same
 * threshold is applied in code by the web app (`lib/articles.ts`).
 */
export const ARTICLE_MIN_BODY_CHARS = 500;
const HAS_BODY = `length(pt::text(body)) >= ${ARTICLE_MIN_BODY_CHARS}`;

/** Articles for the listing page, newest first. */
export const ARTICLES_QUERY = groq`
  *[_type == "article" && defined(slug.current) && ${HAS_BODY}] | order(publishedAt desc) {
    "id": _id,
    title,
    "slug": slug.current,
    excerpt,
    coverImage ${imageProjection},
    "category": category->title,
    "author": author->name,
    readingTime,
    publishedAt,
    featured
  }
`;

/** Single article by slug, with body + author + related. */
export const ARTICLE_BY_SLUG_QUERY = groq`
  *[_type == "article" && slug.current == $slug][0] {
    "id": _id,
    title,
    "slug": slug.current,
    excerpt,
    coverImage ${imageProjection},
    "category": category->title,
    author->{ name, role, bio, "photo": photo${imageProjection} },
    readingTime,
    publishedAt,
    body[]{
      ...,
      _type == "figure" => { "url": asset->url }
    },
    seo,
    "related": relatedArticles[]->{
      title, "slug": slug.current, excerpt,
      coverImage ${imageProjection}, "category": category->title
    }
  }
`;

/** All published programs, in display order. */
export const PROGRAMS_QUERY = groq`
  *[_type == "program" && status == "published"] | order(order asc) {
    "id": _id,
    title,
    "slug": slug.current,
    audience,
    overview,
    heroImage ${imageProjection},
    format,
    duration,
    outcome,
    ctaLabel,
    ctaHref
  }
`;

/** Slugs for static generation. */
export const ARTICLE_SLUGS_QUERY = groq`*[_type == "article" && defined(slug.current) && ${HAS_BODY}].slug.current`;

/**
 * Slug plus the dates the sitemap's `lastmod` is derived from. `_updatedAt` is
 * Sanity's own last-edit timestamp; `publishedAt` is the editor-entered
 * publication date. Both are real document data, never a generation time.
 */
export const ARTICLE_SITEMAP_QUERY = groq`*[_type == "article" && defined(slug.current) && ${HAS_BODY}]{
  "slug": slug.current,
  publishedAt,
  _updatedAt
}`;

/**
 * Paginated, optionally category-filtered article list for the native
 * mobile API (`/api/v1/articles`) — separate from `ARTICLES_QUERY` above
 * because that one has no params and is tied to the web listing page's
 * fixed shape (`category`/`author` flattened to plain strings). This
 * returns `category`/`author` as small objects instead, since the mobile
 * API contract needs a category slug for filtering, not just its title.
 * `$category` is `""` when no filter is requested — `count()` runs the
 * identical filter so pagination metadata reflects the same set the
 * `items` slice was taken from, in one round trip.
 */
export const ARTICLES_LIST_API_QUERY = groq`
  {
    "items": *[
      _type == "article" && defined(slug.current) && ${HAS_BODY}
      && ($category == "" || category->slug.current == $category)
    ] | order(publishedAt desc) [$offset...$end] {
      "id": _id,
      title,
      "slug": slug.current,
      excerpt,
      coverImage ${imageProjection},
      category->{ title, "slug": slug.current },
      author->{ name, role },
      readingTime,
      publishedAt,
      featured
    },
    "total": count(*[
      _type == "article" && defined(slug.current) && ${HAS_BODY}
      && ($category == "" || category->slug.current == $category)
    ])
  }
`;

/**
 * Single article by slug for the native mobile API — separate from
 * `ARTICLE_BY_SLUG_QUERY` above (which the web article page consumes and
 * whose flattened `category`/author-without-photo shape must not change).
 * `related` is bounded to the same compact fields as the list query and
 * never re-expands into `body`/`related` again, so a chain of related
 * articles can never inflate the response.
 */
export const ARTICLE_API_BY_SLUG_QUERY = groq`
  *[_type == "article" && slug.current == $slug && ${HAS_BODY}][0] {
    "id": _id,
    title,
    "slug": slug.current,
    excerpt,
    coverImage ${imageProjection},
    category->{ title, "slug": slug.current },
    author->{ name, role, "photo": photo${imageProjection} },
    readingTime,
    publishedAt,
    featured,
    body[]{
      ...,
      _type == "figure" => { "url": asset->url }
    },
    "related": relatedArticles[]->{
      "id": _id,
      title,
      "slug": slug.current,
      excerpt,
      coverImage ${imageProjection},
      category->{ title, "slug": slug.current },
      publishedAt,
      readingTime
    }
  }
`;

/**
 * A single published assessment by slug, with its full question/scoring
 * definition. Generic across every assessment the `assessment` document
 * type can define — `$slug` is the only thing that picks out a specific
 * one (e.g. Capacity Assessment); nothing here is specific to that content.
 */
export const ASSESSMENT_BY_SLUG_QUERY = groq`
  *[_type == "assessment" && slug.current == $slug && status == "published"][0] {
    "id": _id,
    title,
    "slug": slug.current,
    questions[] {
      key,
      text,
      choices[] { key, label, value }
    },
    "scoringMethod": scoringLogic.method,
    resultTiers[] { key, title, minScore, maxScore, description },
    emailSequence,
    crmPipeline,
    seo { seoTitle, seoDescription }
  }
`;

/**
 * Published PowerDrops for the native mobile library, optionally narrowed
 * by category and/or featured-only — same `{"items", "total"}` dual-query
 * shape as `ARTICLES_LIST_API_QUERY` so pagination metadata reflects the
 * identical filtered set in one round trip. `$category` is `""` and
 * `$featuredOnly` is `false` when no filter is requested. Ordered by the
 * editor's manual `sortOrder` first (undefined sorts last), then title, so
 * the product owner controls display order rather than publish date.
 */
export const POWER_DROPS_LIST_API_QUERY = groq`
  {
    "items": *[
      _type == "powerDrop" && defined(slug.current) && status == "published"
      && ($category == "" || category == $category)
      && (!$featuredOnly || featured == true)
    ] | order(sortOrder asc, title asc) [$offset...$end] {
      "id": _id,
      title,
      "slug": slug.current,
      category,
      description,
      cardImage ${imageProjection},
      focus,
      featured,
      "isFree": coalesce(freeAccess, false)
    },
    "total": count(*[
      _type == "powerDrop" && defined(slug.current) && status == "published"
      && ($category == "" || category == $category)
      && (!$featuredOnly || featured == true)
    ])
  }
`;

/** A single published PowerDrop by slug, with the fields the detail screen needs. */
export const POWER_DROP_API_BY_SLUG_QUERY = groq`
  *[_type == "powerDrop" && slug.current == $slug && status == "published"][0] {
    "id": _id,
    title,
    "slug": slug.current,
    category,
    description,
    cardImage ${imageProjection},
    duration,
    focus,
    instructions,
    anchorStatement,
    featured,
    "isFree": coalesce(freeAccess, false)
  }
`;

/**
 * The Return Path's copy + timings - the `returnPathContent` singleton.
 * Missing fields are filled from the code defaults by the caller
 * (apps/web/src/components/return-path/content.ts).
 */
export const RETURN_PATH_CONTENT_QUERY = groq`*[_id == "returnPathContent"][0]{
  intro, settings, choose, practice, checkpoints, ending, email, timings
}`;

/**
 * The TNSI app sales page's copy - the `appSalesPage` singleton. Missing fields are filled from the
 * code defaults by the caller (apps/web/src/content/app-sales-page.ts).
 */
export const APP_SALES_PAGE_QUERY = groq`*[_id == "appSalesPage"][0]{
  settings, hero, recognition, how, states, inside, foundation, fit, plans, faq, final, companions, seo
}`;

/**
 * A guided exercise by slug, shaped exactly as `parseGuidedExercise` (packages/core) expects:
 * `slug` flattened from the slug object, and the Sanity `_key`s left out. The app validates the
 * result, so a half-edited document is shown as "not available" rather than a broken exercise.
 */
export const GUIDED_EXERCISE_BY_SLUG_QUERY = groq`*[_type == "guidedExercise" && slug.current == $slug][0]{
  "slug": slug.current,
  title, subtitle, intro, durationLabel, kind, contentNote, safePlace, whyThisWorks,
  "steps": steps[]{
    id, type, title, body, actionLabel, question, help, multiple, skippable, max, lowLabel, highLabel, placeholder,
    "options": options[]{ id, label }
  },
  "summary": summary{
    heading, intro, showAnswers,
    "compare": compare[]{ label, beforeStepId, afterStepId }
  },
  closing{ heading, message },
  "design": screensDesign,
  "selfTalk": selfTalk{
    mode, eyebrow, meta, whenToUse, wordsHint, wordsNote, questions, wroteLabel,
    "phrases": phrases[]{ id, text, you, gentler, instead }
  },
  ritual
}`;

/**
 * Recommendation candidates: published PowerDrops and Somatic Cards that
 * carry Human Expansion Theory conditions. Untagged items are deliberately
 * absent - an item with no `hetConditions` is never recommended.
 */
export const HET_POWER_DROPS_QUERY = groq`
  *[_type == "powerDrop" && defined(slug.current) && status == "published" && count(hetConditions) > 0] {
    "id": _id,
    title,
    "slug": slug.current,
    description,
    "tags": hetConditions,
    "isFree": coalesce(freeAccess, false)
  }
`;

export const HET_SOMATIC_CARDS_QUERY = groq`
  *[_type == "somaticCard" && defined(slug.current) && status == "published" && count(hetConditions) > 0
    && (!defined(series) || series->status == "published")] {
    "id": _id,
    title,
    "slug": slug.current,
    "description": coalesce(invitation, purpose),
    "tags": hetConditions,
    "isFree": coalesce(freeAccess, false)
  }
`;

/**
 * Every published PowerDrop and Somatic Card, with its draft protection-pattern tags, for the check-in
 * follow-up. Unlike the recommendation pools above this does NOT require `hetConditions`: the cards a
 * pattern's two picks name must be findable whatever their condition tags say. Both kinds carry the
 * free/paid tag (`freeAccess`); an untagged item counts as paid.
 */
export const CHECKIN_FOLLOW_UP_ITEMS_QUERY = groq`
  *[_type in ["powerDrop", "somaticCard"] && defined(slug.current) && status == "published"
    && (!defined(series) || series->status == "published")] {
    "kind": _type,
    "id": _id,
    title,
    "slug": slug.current,
    "description": select(_type == "somaticCard" => coalesce(invitation, purpose), description),
    "patterns": coalesce(protectionPatterns, []),
    "isFree": coalesce(freeAccess, false)
  }
`;

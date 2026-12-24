import { GuideArticleRecord } from '@/src/types/contracts';
import { sanitizeUrlSlug } from '@/src/lib/routing';
import { toPersianDigits } from '@/src/lib/booking';

/**
 * Generates a clean URL slug for an article, preserving explicit WP slug when present.
 */
export function resolveArticleSlug(article: Pick<GuideArticleRecord, 'id' | 'slug' | 'title'>): string {
  const explicit = article.slug?.trim();
  if (explicit) {
    const clean = sanitizeUrlSlug(explicit);
    if (clean) return clean;
  }
  return sanitizeUrlSlug(article.id) || sanitizeUrlSlug(article.title) || 'article';
}

/**
 * Estimates reading time in minutes from Persian article body text (approx. 170 words/min).
 */
export function estimateReadMinutes(
  article: Pick<GuideArticleRecord, 'readMinutes' | 'readTime' | 'paragraphs' | 'excerpt' | 'title'>,
): number {
  if (typeof article.readMinutes === 'number' && Number.isFinite(article.readMinutes) && article.readMinutes >= 1) {
    return Math.round(article.readMinutes);
  }
  const match = (article.readTime ?? '').match(/([0-9۰-۹]+)/);
  if (match) {
    const normalized = match[1].replace(/[۰-۹]/g, (d) =>
      String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)),
    );
    const parsed = parseInt(normalized, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      return parsed;
    }
  }
  const fullText = [article.title, article.excerpt, ...(article.paragraphs ?? [])].join(' ');
  const words = fullText.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 170));
}

export function formatReadTime(
  article: Pick<GuideArticleRecord, 'readMinutes' | 'readTime' | 'paragraphs' | 'excerpt' | 'title'>,
): string {
  const mins = estimateReadMinutes(article);
  return `${toPersianDigits(mins)} دقیقه مطالعه`;
}

export function getArticleCategories(article: Pick<GuideArticleRecord, 'category' | 'categories'>): string[] {
  const set = new Set<string>();
  if (Array.isArray(article.categories)) {
    article.categories.forEach((c) => {
      const clean = c.trim();
      if (clean) set.add(clean);
    });
  }
  if (article.category?.trim()) {
    set.add(article.category.trim());
  }
  return Array.from(set);
}

export function getArticleTags(article: Pick<GuideArticleRecord, 'tags'>): string[] {
  if (!Array.isArray(article.tags)) return [];
  return Array.from(new Set(article.tags.map((t) => t.trim()).filter(Boolean)));
}

export function getAllArticleCategories(articles: GuideArticleRecord[]): string[] {
  const set = new Set<string>();
  articles
    .filter((a) => a.enabled)
    .forEach((a) => getArticleCategories(a).forEach((c) => set.add(c)));
  return Array.from(set);
}

export function getAllArticleTags(articles: GuideArticleRecord[]): string[] {
  const set = new Set<string>();
  articles
    .filter((a) => a.enabled)
    .forEach((a) => getArticleTags(a).forEach((t) => set.add(t)));
  return Array.from(set);
}

/**
 * Finds related articles sharing categories or taxonomy tags with the target article.
 */
export function getRelatedArticles(
  articles: GuideArticleRecord[],
  target: GuideArticleRecord,
  limit = 3,
): GuideArticleRecord[] {
  const targetCats = new Set(getArticleCategories(target));
  const targetTags = new Set(getArticleTags(target));

  return articles
    .filter((a) => a.enabled && a.id !== target.id)
    .map((candidate) => {
      let score = 0;
      getArticleCategories(candidate).forEach((c) => {
        if (targetCats.has(c)) score += 3;
      });
      getArticleTags(candidate).forEach((t) => {
        if (targetTags.has(t)) score += 2;
      });
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.candidate);
}

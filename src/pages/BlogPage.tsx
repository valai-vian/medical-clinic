import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, Clock, Search, User, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Ripple, TiltCard, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, Reveal } from '../motion';
import { getBlogPosts } from '../services/storage';
import type { BlogPost } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export function BlogPage() {
  const t = useT();
  useDocumentTitle(t.blogPage.title);
  const prefersReducedMotion = useReducedMotion();

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    let active = true;

    async function loadPosts() {
      setIsLoading(true);
      try {
        const list = await getBlogPosts();
        if (!active) return;
        setPosts(Array.isArray(list) ? list : []);
      } catch (error) {
        console.error('Failed to load blog posts:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadPosts();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const post of posts) {
      if (post.category && !seen.has(post.category)) {
        seen.add(post.category);
        list.push(post.category);
      }
    }
    return list;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== 'all' && post.category !== selectedCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        post.title.toLowerCase().includes(query) ||
        post.excerpt.toLowerCase().includes(query) ||
        post.authorName.toLowerCase().includes(query) ||
        post.category.toLowerCase().includes(query) ||
        post.content.some((para) => para.toLowerCase().includes(query))
      );
    });
  }, [posts, selectedCategory, searchQuery]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const chipSpringTransition = prefersReducedMotion
    ? { duration: 0.08 }
    : { type: 'spring' as const, stiffness: 420, damping: 32 };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-green-deep dark:text-tan mb-2">
            <BookOpen className="w-4 h-4" />
            <span>{t.blogPage.eyebrow}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.blogPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.blogPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Search & Category Filter */}
      <Reveal delay={0.04}>
        <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-ink/50 dark:text-cream/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.blogPage.searchPlaceholder}
              aria-label={t.blogPage.searchPlaceholder}
              className="w-full pl-11 pr-10 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t.blogPage.clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-ink/60 dark:text-cream/60 hover:bg-tan/25"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  tap();
                  setSelectedCategory('all');
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  selectedCategory === 'all'
                    ? 'text-cream'
                    : 'bg-white/60 dark:bg-[#1e1813] text-ink/75 dark:text-cream/75 border border-brown/12 dark:border-tan/15 hover:bg-tan/25'
                }`}
              >
                {selectedCategory === 'all' ? (
                  <motion.span
                    layoutId="blog-category-pill"
                    transition={chipSpringTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-green-deep"
                  />
                ) : null}
                <span className="relative z-10">{t.blogPage.allCategories}</span>
              </motion.button>
            </Ripple>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <Ripple key={cat} className="inline-flex rounded-full">
                  <motion.button
                    type="button"
                    aria-pressed={isSelected}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    onClick={() => {
                      tap();
                      setSelectedCategory(cat);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                      isSelected
                        ? 'text-cream'
                        : 'bg-white/60 dark:bg-[#1e1813] text-ink/75 dark:text-cream/75 border border-brown/12 dark:border-tan/15 hover:bg-tan/25'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="blog-category-pill"
                        transition={chipSpringTransition}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-green-deep"
                      />
                    ) : null}
                    <span className="relative z-10">{cat}</span>
                  </motion.button>
                </Ripple>
              );
            })}
          </div>
        </section>
      </Reveal>

      {/* Articles Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-3xl overflow-hidden bg-white/75 dark:bg-[#221c16] border border-brown/10 dark:border-tan/12 animate-pulse"
            >
              <div className="h-56 bg-brown/12 dark:bg-tan/10" />
              <div className="p-6 space-y-3">
                <div className="h-4 w-28 rounded-full bg-brown/12 dark:bg-tan/15" />
                <div className="h-6 w-3/4 rounded-full bg-brown/15 dark:bg-tan/20" />
                <div className="h-12 w-full rounded-2xl bg-brown/10 dark:bg-tan/10" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <Reveal>
          <section className="glass-panel rounded-3xl p-10 text-center max-w-xl mx-auto space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-green-deep/10 dark:bg-tan/12 text-green-deep dark:text-tan flex items-center justify-center">
              <LeafSprig className="w-10 h-10" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
              {t.blogPage.emptyTitle}
            </h2>
            <p className="text-sm text-ink/75 dark:text-cream/75">
              {t.blogPage.emptyDescription}
            </p>
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  tap();
                  resetFilters();
                }}
                className="tan-pill-btn text-sm"
              >
                {t.blogPage.resetFilters}
              </motion.button>
            </Ripple>
          </section>
        </Reveal>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
        >
          <AnimatePresence mode="popLayout">
            {filteredPosts.map((post) => (
              <motion.article
                key={post.id}
                layout={!prefersReducedMotion}
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: prefersReducedMotion ? 0 : 12 }}
                transition={{
                  duration: prefersReducedMotion ? 0.1 : MOTION_DURATION.fast,
                  ease: MOTION_EASE,
                }}
                className="h-full"
              >
                <TiltCard className="h-full rounded-3xl" data-cursor-label="View">
                  <div className="clinic-card h-full flex flex-col rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy">
                    <Ripple className="h-full flex flex-col rounded-3xl">
                      <Link
                        to={`/blog/${post.id}`}
                        onClick={() => tap()}
                        className="block h-56 overflow-hidden"
                      >
                        <ClinicImage
                          seed={post.photoSeed}
                          alt={post.title}
                          className="w-full h-full"
                        />
                      </Link>

                      <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs text-ink/65 dark:text-cream/65">
                            <span className="px-3 py-1 rounded-full font-semibold bg-green-deep/10 dark:bg-tan/15 text-green-deep dark:text-tan">
                              {post.category}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{post.publishedAt}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3.5 h-3.5" />
                              <span>
                                {post.readTimeMinutes} {t.blogPage.minutesReadSuffix}
                              </span>
                            </span>
                          </div>

                          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink dark:text-cream leading-snug">
                            <Link
                              to={`/blog/${post.id}`}
                              onClick={() => tap()}
                              className="hover:text-green-deep dark:hover:text-tan transition-colors"
                            >
                              {post.title}
                            </Link>
                          </h2>

                          <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 leading-relaxed">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-brown/10 dark:border-tan/12 flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-ink/75 dark:text-cream/75">
                            <User className="w-3.5 h-3.5 text-green-deep dark:text-tan" />
                            <span>{post.authorName}</span>
                          </span>

                          <Link
                            to={`/blog/${post.id}`}
                            onClick={() => tap()}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            <span>{t.blogPage.readArticle}</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </Ripple>
                  </div>
                </TiltCard>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

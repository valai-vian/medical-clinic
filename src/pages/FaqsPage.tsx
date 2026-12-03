import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Magnetic, Ripple, Spotlight, tap } from '../interactions';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING, MOTION_TRANSITION, Reveal } from '../motion';
import { getFAQs } from '../services/storage';
import type { FAQItem } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export function FaqsPage() {
  const t = useT();
  useDocumentTitle(t.faqsPage.title);
  const prefersReducedMotion = useReducedMotion();

  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadFaqs() {
      setIsLoading(true);
      try {
        const list = await getFAQs();
        if (!active) return;
        const safeList = Array.isArray(list) ? list : [];
        setFaqs(safeList);
        if (safeList.length > 0) {
          setOpenFaqId(safeList[0].id);
        }
      } catch (error) {
        console.error('Failed to load FAQs:', error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadFaqs();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of faqs) {
      if (item.category && !seen.has(item.category)) {
        seen.add(item.category);
        list.push(item.category);
      }
    }
    return list;
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return faqs.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
      );
    });
  }, [faqs, selectedCategory, searchQuery]);

  // Ensure openFaqId remains visible or reset cleanly when filtered out
  useEffect(() => {
    if (openFaqId && !filteredFaqs.some((item) => item.id === openFaqId)) {
      setOpenFaqId(filteredFaqs[0]?.id ?? null);
    }
  }, [filteredFaqs, openFaqId]);

  const handleToggle = (id: string) => {
    tap();
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const chipSpringTransition = prefersReducedMotion
    ? { duration: MOTION_DURATION.press }
    : MOTION_SPRING.standard;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header */}
      <Reveal>
        <section className="glass-panel rounded-3xl p-7 sm:p-10 lg:p-12">
          <p className="text-xs sm:text-sm font-medium text-green-deep dark:text-tan tracking-wide mb-2">
            {t.faqsPage.eyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink dark:text-cream mb-3">
            {t.faqsPage.title}
          </h1>
          <p className="text-base text-ink/80 dark:text-cream/80 max-w-2xl leading-relaxed">
            {t.faqsPage.subtitle}
          </p>
        </section>
      </Reveal>

      {/* Search & Category Filter */}
      <Reveal delay={0.04}>
        <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-ink/50 dark:text-cream/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.faqsPage.searchPlaceholder}
                aria-label={t.faqsPage.searchPlaceholder}
                className="w-full pl-11 pr-10 py-2.5 rounded-full text-sm bg-white/85 dark:bg-[#1e1813] border border-brown/18 dark:border-tan/22 text-ink dark:text-cream placeholder:text-ink/45 dark:placeholder:text-cream/45 focus:outline-none focus:border-green-deep dark:focus:border-tan"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.faqsPage.clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-ink/60 dark:text-cream/60 hover:bg-tan/25 focus-visible:bg-tan/25 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            <p className="text-xs sm:text-sm font-medium text-ink/70 dark:text-cream/70 tabular-nums">
              {filteredFaqs.length}{' '}
              {filteredFaqs.length === 1
                ? t.faqsPage.resultsSingular
                : t.faqsPage.resultsPlural}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Ripple className="inline-flex rounded-full">
              <motion.button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                transition={MOTION_TRANSITION.press}
                onClick={() => {
                  tap();
                  setSelectedCategory('all');
                }}
                className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                  selectedCategory === 'all'
                    ? 'text-cream'
                    : 'bg-white/60 dark:bg-[#1e1813] text-ink/75 dark:text-cream/75 border border-brown/12 dark:border-tan/15 hover:bg-tan/25 focus-visible:bg-tan/25'
                }`}
              >
                {selectedCategory === 'all' ? (
                  <motion.span
                    layoutId="faqs-category-pill"
                    transition={chipSpringTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-green-deep"
                  />
                ) : null}
                <span className="relative z-10">{t.faqsPage.allCategories}</span>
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
                    transition={MOTION_TRANSITION.press}
                    onClick={() => {
                      tap();
                      setSelectedCategory(cat);
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan ${
                      isSelected
                        ? 'text-cream'
                        : 'bg-white/60 dark:bg-[#1e1813] text-ink/75 dark:text-cream/75 border border-brown/12 dark:border-tan/15 hover:bg-tan/25 focus-visible:bg-tan/25'
                    }`}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="faqs-category-pill"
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

      {/* Accordion List */}
      {isLoading ? (
        <div className="space-y-4 max-w-4xl mx-auto">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="glass-panel rounded-3xl h-20 animate-pulse" />
          ))}
        </div>
      ) : filteredFaqs.length === 0 ? (
        <Reveal>
          <section className="glass-panel rounded-3xl p-10 text-center max-w-xl mx-auto space-y-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-green-deep/10 dark:bg-tan/12 text-green-deep dark:text-tan flex items-center justify-center">
              <LeafSprig className="w-10 h-10" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
              {t.faqsPage.emptyTitle}
            </h2>
            <p className="text-sm text-ink/75 dark:text-cream/75">
              {t.faqsPage.emptyDescription}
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
                {t.faqsPage.resetFilters}
              </motion.button>
            </Ripple>
          </section>
        </Reveal>
      ) : (
        <Reveal delay={0.05}>
          <div className="space-y-4 max-w-4xl mx-auto">
            {filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              const headingId = `faq-btn-${faq.id}`;
              const panelId = `faq-panel-${faq.id}`;

              return (
                <Spotlight key={faq.id} className="rounded-3xl">
                  <article className="glass-panel rounded-3xl overflow-hidden border border-brown/12 dark:border-tan/15 hover:border-green-deep/25 focus-within:border-green-deep/25 dark:hover:border-tan/30 dark:focus-within:border-tan/30 transition-colors duration-200">
                    <h3>
                      <Ripple className="rounded-t-3xl">
                        <motion.button
                          id={headingId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                          transition={MOTION_TRANSITION.press}
                          onClick={() => handleToggle(faq.id)}
                          className="w-full px-6 sm:px-8 py-5 sm:py-6 text-left flex items-start justify-between gap-4 hover:bg-tan/15 focus-visible:bg-tan/15 dark:hover:bg-tan/10 dark:focus-visible:bg-tan/10 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                        >
                          <div className="space-y-1">
                            <span className="inline-block text-[11px] font-semibold text-green-deep dark:text-tan">
                              {faq.category}
                            </span>
                            <span className="block font-display text-lg sm:text-xl font-semibold text-ink dark:text-cream leading-snug">
                              {faq.question}
                            </span>
                          </div>
                          <motion.span
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            transition={
                              prefersReducedMotion
                                ? { duration: MOTION_DURATION.press }
                                : MOTION_SPRING.standard
                            }
                            className={`mt-1 w-8 h-8 rounded-full border border-brown/15 dark:border-tan/25 flex items-center justify-center text-ink dark:text-cream shrink-0 transition-colors duration-200 ${
                              isOpen ? 'bg-tan/40 dark:bg-tan/20' : ''
                            }`}
                          >
                            <ChevronDown className="w-4 h-4" />
                          </motion.span>
                        </motion.button>
                      </Ripple>
                    </h3>

                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={headingId}
                          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: prefersReducedMotion ? 0 : -6 }}
                          transition={{
                            duration: prefersReducedMotion
                              ? MOTION_DURATION.press
                              : MOTION_DURATION.hover,
                            ease: MOTION_EASE,
                          }}
                          style={{ willChange: 'transform, opacity' }}
                        >
                          <div className="px-6 sm:px-8 pb-6 pt-1 text-sm sm:text-base text-ink/80 dark:text-cream/80 leading-relaxed border-t border-brown/8 dark:border-tan/10">
                            {faq.answer}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </article>
                </Spotlight>
              );
            })}
          </div>
        </Reveal>
      )}

      {/* Still have a question CTA */}
      <Reveal delay={0.06}>
        <Spotlight className="rounded-3xl max-w-4xl mx-auto">
          <section className="rounded-3xl bg-green-deep text-cream p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-earthy">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-tan text-brown-dark flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-cream mb-1">
                  {t.faqsPage.stillHaveQuestionsTitle}
                </h2>
                <p className="text-sm text-cream/85 max-w-xl leading-relaxed">
                  {t.faqsPage.stillHaveQuestionsBody}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Magnetic>
                <Ripple className="inline-flex rounded-full">
                  <motion.div
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={MOTION_TRANSITION.press}
                  >
                    <Link
                      to="/contact"
                      onClick={() => tap()}
                      className="tan-pill-btn text-sm"
                    >
                      {t.faqsPage.contactCta}
                    </Link>
                  </motion.div>
                </Ripple>
              </Magnetic>

              <Ripple className="inline-flex rounded-full">
                <motion.div
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={MOTION_TRANSITION.press}
                >
                  <Link
                    to="/book"
                    onClick={() => tap()}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold border border-cream/35 text-cream hover:bg-cream/10 focus-visible:bg-cream/10 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-tan"
                  >
                    {t.faqsPage.bookCta}
                  </Link>
                </motion.div>
              </Ripple>
            </div>
          </section>
        </Spotlight>
      </Reveal>
    </div>
  );
}

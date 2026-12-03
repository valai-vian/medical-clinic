import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ClinicImage } from '../components/ClinicImage';
import { LeafDivider, LeafSprig } from '../components/Leaf';
import { useT } from '../i18n';
import { Magnetic, Ripple, TiltCard, tap } from '../interactions';
import { Reveal, Stagger, StaggerItem } from '../motion';
import { getBlogPostById, getBlogPosts, getDoctorById } from '../services/storage';
import type { BlogPost, Doctor } from '../types/clinic';
import { useDocumentTitle } from '../utils/useDocumentTitle';

export function BlogDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useT();
  const prefersReducedMotion = useReducedMotion();

  const [post, setPost] = useState<BlogPost | null>(null);
  const [authorDoctor, setAuthorDoctor] = useState<Doctor | null>(null);
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      setIsLoading(true);
      if (!id) {
        setPost(null);
        setAuthorDoctor(null);
        setIsLoading(false);
        return;
      }

      try {
        const [foundPost, postsList] = await Promise.all([
          getBlogPostById(id),
          getBlogPosts(),
        ]);
        if (!active) return;

        setAllPosts(Array.isArray(postsList) ? postsList : []);
        if (!foundPost) {
          setPost(null);
          setAuthorDoctor(null);
          setIsLoading(false);
          return;
        }

        setPost(foundPost);
        if (foundPost.authorDoctorId) {
          const doc = await getDoctorById(foundPost.authorDoctorId);
          if (active) {
            setAuthorDoctor(doc);
          }
        }
      } catch (error) {
        console.error('Failed to load blog article:', error);
        if (active) {
          setPost(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadArticle();
    return () => {
      active = false;
    };
  }, [id]);

  useDocumentTitle(
    isLoading
      ? t.blogPage.title
      : post
        ? post.title
        : t.blogPage.notFoundTitle,
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    return allPosts.filter((item) => item.id !== post.id).slice(0, 2);
  }, [allPosts, post]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-5 w-36 rounded-full bg-brown/15 dark:bg-tan/15" />
        <div className="glass-panel rounded-3xl overflow-hidden">
          <div className="h-64 sm:h-80 bg-brown/12 dark:bg-tan/10" />
          <div className="p-8 space-y-4">
            <div className="h-8 w-3/4 rounded-full bg-brown/15 dark:bg-tan/20" />
            <div className="h-4 w-full rounded-full bg-brown/10 dark:bg-tan/10" />
            <div className="h-4 w-5/6 rounded-full bg-brown/10 dark:bg-tan/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <Reveal>
        <section className="glass-panel rounded-3xl p-10 sm:p-14 text-center max-w-2xl mx-auto space-y-5">
          <div className="mx-auto w-20 h-20 rounded-3xl bg-green-deep/10 dark:bg-tan/10 text-green-deep dark:text-tan flex items-center justify-center">
            <LeafSprig className="w-12 h-12" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink dark:text-cream">
            {t.blogPage.notFoundTitle}
          </h1>
          <p className="text-sm sm:text-base text-ink/75 dark:text-cream/75 max-w-md mx-auto">
            {t.blogPage.notFoundDescription}
          </p>
          <div className="flex justify-center">
            <LeafDivider className="w-40 h-6 text-green-deep/50 dark:text-tan/50" />
          </div>
          <div className="flex justify-center">
            <Ripple className="inline-flex rounded-full">
              <motion.div
                className="inline-flex"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              >
                <Link to="/blog" onClick={() => tap()} className="tan-pill-btn text-sm">
                  {t.blogPage.browseAllArticles}
                </Link>
              </motion.div>
            </Ripple>
          </div>
        </section>
      </Reveal>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-10 sm:space-y-12">
      <div>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-sm font-semibold text-green-deep dark:text-tan hover:underline underline-offset-4"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.blogPage.backToBlog}</span>
        </Link>
      </div>

      <Reveal>
        <article className="glass-panel rounded-3xl overflow-hidden">
          <div className="h-64 sm:h-88 overflow-hidden">
            <ClinicImage
              seed={post.photoSeed}
              alt={post.title}
              className="w-full h-full"
            />
          </div>

          <div className="p-6 sm:p-10 lg:p-12 space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-ink/70 dark:text-cream/70">
              <span className="px-3.5 py-1 rounded-full font-semibold bg-green-deep/12 dark:bg-tan/18 text-green-deep dark:text-tan">
                {post.category}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4" />
                <span>{post.publishedAt}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-4 h-4" />
                <span>
                  {post.readTimeMinutes} {t.blogPage.minutesReadSuffix}
                </span>
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink dark:text-cream leading-tight">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-ink/80 dark:text-cream/80 leading-relaxed font-medium">
              {post.excerpt}
            </p>

            <LeafDivider className="w-40 h-6 text-green-deep/50 dark:text-tan/50" />

            <div className="space-y-5 text-base text-ink/85 dark:text-cream/85 leading-relaxed">
              {post.content.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Author Box */}
            <div className="pt-6 mt-6 border-t border-brown/12 dark:border-tan/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-green-deep/12 dark:bg-tan/18 text-green-deep dark:text-tan flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs text-ink/60 dark:text-cream/60">
                    {t.blogPage.writtenByLabel}
                  </span>
                  <p className="font-display text-lg font-semibold text-ink dark:text-cream">
                    {authorDoctor?.name ?? post.authorName}
                  </p>
                  {authorDoctor ? (
                    <p className="text-xs text-ink/70 dark:text-cream/70">
                      {authorDoctor.specialization}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {authorDoctor ? (
                  <Ripple className="inline-flex rounded-full">
                    <motion.div
                      className="inline-flex"
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    >
                      <Link
                        to={`/doctors/${authorDoctor.id}`}
                        onClick={() => tap()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-green-deep/25 dark:border-tan/30 text-green-deep dark:text-tan hover:bg-green-deep/8 dark:hover:bg-tan/15 transition-colors"
                      >
                        {t.blogPage.viewDoctorProfile}
                      </Link>
                    </motion.div>
                  </Ripple>
                ) : null}
                <Magnetic className="inline-block">
                  <motion.div
                    className="inline-flex"
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  >
                    <Ripple className="inline-flex rounded-full">
                      <Link
                        to={authorDoctor ? `/book?doctor=${authorDoctor.id}` : '/book'}
                        onClick={() => tap()}
                        className="tan-pill-btn text-xs sm:text-sm"
                      >
                        {t.blogPage.bookWithAuthor}
                      </Link>
                    </Ripple>
                  </motion.div>
                </Magnetic>
              </div>
            </div>
          </div>
        </article>
      </Reveal>

      {/* Related Articles */}
      {relatedPosts.length > 0 ? (
        <section className="space-y-6">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink dark:text-cream">
              {t.blogPage.relatedHeading}
            </h2>
          </Reveal>

          <Stagger className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {relatedPosts.map((item) => (
              <StaggerItem key={item.id}>
                <TiltCard className="h-full rounded-3xl" data-cursor-label="View">
                  <div className="clinic-card h-full rounded-3xl overflow-hidden bg-white/80 dark:bg-[#221c16] border border-brown/12 dark:border-tan/15 shadow-earthy">
                    <Ripple className="h-full rounded-3xl">
                      <Link
                        to={`/blog/${item.id}`}
                        onClick={() => tap()}
                        className="block h-full p-6 space-y-2.5 focus-visible:outline-2 focus-visible:outline-green-deep dark:focus-visible:outline-tan"
                      >
                        <span className="text-xs font-semibold text-green-deep dark:text-tan">
                          {item.category}
                        </span>
                        <h3 className="font-display text-lg font-semibold text-ink dark:text-cream leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-ink/75 dark:text-cream/75 line-clamp-2">
                          {item.excerpt}
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-deep dark:text-tan pt-1">
                          <span>{t.blogPage.readArticle}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    </Ripple>
                  </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      ) : null}
    </div>
  );
}

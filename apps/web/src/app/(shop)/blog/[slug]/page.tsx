import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { buildMetadata, articleSchema, breadcrumbSchema, SITE_URL } from '@/lib/seo';
import { renderMarkdown } from '@/lib/markdown';
import { formatDate } from '@/lib/format';

export const revalidate = 300;

async function getPost(slug: string) {
  return prisma.post.findFirst({ where: { slug, published: true, publishedAt: { lte: new Date() } } });
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const post = await getPost(params.slug);
  if (!post) return buildMetadata({ title: 'Story not found', path: `/blog/${params.slug}`, noIndex: true });
  return buildMetadata({
    title: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt ?? undefined,
    path: `/blog/${params.slug}`,
    image: post.coverImage ?? undefined,
    type: 'article',
  });
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = await getPost(params.slug);
  if (!post) notFound();

  const body = renderMarkdown(post.bodyMarkdown);

  return (
    <article className="container max-w-3xl py-12">
      <Script
        id={`article-${post.slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            articleSchema({
              title: post.title,
              description: post.excerpt,
              slug: post.slug,
              image: post.coverImage,
              author: post.author,
              publishedAt: post.publishedAt,
              updatedAt: post.updatedAt,
            }),
          ),
        }}
      />
      <Script
        id={`crumb-${post.slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbSchema([
              { name: 'Home', url: SITE_URL },
              { name: 'Journal', url: `${SITE_URL}/blog` },
              { name: post.title, url: `${SITE_URL}/blog/${post.slug}` },
            ]),
          ),
        }}
      />

      <nav className="mb-6 text-xs text-ink-700">
        <Link href="/" className="hover:text-maroon-600">Home</Link>
        <span className="mx-2">/</span>
        <Link href="/blog" className="hover:text-maroon-600">Journal</Link>
      </nav>

      <header>
        {post.publishedAt && (
          <p className="text-xs uppercase tracking-wider text-ink-500">{formatDate(post.publishedAt)}</p>
        )}
        <h1 className="mt-2 font-display text-4xl text-maroon-600 lg:text-5xl">{post.title}</h1>
        {post.author && <p className="mt-3 text-sm text-ink-600">By {post.author}</p>}
      </header>

      {post.coverImage && (
        <div className="relative mt-8 aspect-[3/2] overflow-hidden bg-ivory-200">
          <Image src={post.coverImage} alt={post.title} fill priority sizes="(min-width:768px) 768px, 100vw" className="object-cover" />
        </div>
      )}

      <div
        className="mt-8 text-lg text-ink-800"
        dangerouslySetInnerHTML={{ __html: body }}
      />

      {post.tags.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-2">
          {post.tags.map((t) => (
            <span key={t} className="rounded-full bg-ivory-200 px-3 py-1 text-xs text-ink-700">#{t}</span>
          ))}
        </div>
      )}

      <div className="mt-12 border-t border-ivory-300 pt-8">
        <Link href="/blog" className="text-maroon-600 underline underline-offset-4">← Back to the Journal</Link>
      </div>
    </article>
  );
}

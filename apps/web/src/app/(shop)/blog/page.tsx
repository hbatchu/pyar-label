import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { buildMetadata } from '@/lib/seo';
import { formatDate } from '@/lib/format';

export const revalidate = 300;

export const metadata: Metadata = buildMetadata({
  title: 'Journal',
  description: 'Styling notes, fabric stories and new drops from PYAR The Ethnic Label.',
  path: '/blog',
});

export default async function BlogIndex() {
  const posts = await prisma.post.findMany({
    where: { published: true, publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: 'desc' },
    take: 60,
  });

  return (
    <div className="container py-12">
      <header className="text-center">
        <h1 className="font-display text-display-lg text-maroon-600">The PYAR Journal</h1>
        <p className="mx-auto mt-3 max-w-xl text-lg text-ink-700">
          Styling notes, fabric stories and the thinking behind each collection.
        </p>
      </header>

      {posts.length === 0 ? (
        <p className="py-20 text-center text-ink-700">No stories yet — check back soon.</p>
      ) : (
        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <article key={p.id} className="group">
              <Link href={`/blog/${p.slug}`} className="block">
                {p.coverImage && (
                  <div className="relative aspect-[3/2] overflow-hidden bg-ivory-200">
                    <Image src={p.coverImage} alt={p.title} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                )}
                <div className="mt-4">
                  {p.publishedAt && (
                    <p className="text-xs uppercase tracking-wider text-ink-500">{formatDate(p.publishedAt)}</p>
                  )}
                  <h2 className="mt-1 font-display text-2xl text-ink-900 group-hover:text-maroon-600">{p.title}</h2>
                  {p.excerpt && <p className="mt-2 text-base text-ink-700 line-clamp-3">{p.excerpt}</p>}
                </div>
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

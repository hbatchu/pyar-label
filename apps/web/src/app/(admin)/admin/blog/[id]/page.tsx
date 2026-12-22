import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { PostForm } from '@/components/admin/post-form';

export const dynamic = 'force-dynamic';

export default async function EditPostPage({ params }: { params: { id: string } }) {
  const post = await prisma.post.findUnique({ where: { id: params.id } });
  if (!post) notFound();

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl text-maroon-600">Edit post</h1>
        <div className="flex gap-4 text-sm">
          {post.published && (
            <Link href={`/blog/${post.slug}`} className="text-maroon-600 hover:underline" target="_blank">View ↗</Link>
          )}
          <Link href="/admin/blog" className="text-maroon-600 hover:underline">← Back to Journal</Link>
        </div>
      </div>
      <PostForm post={post} />
    </div>
  );
}

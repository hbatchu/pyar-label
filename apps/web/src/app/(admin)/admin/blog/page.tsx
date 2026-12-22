import Link from 'next/link';
import { prisma } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { deletePost } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminBlogPage() {
  const posts = await prisma.post.findMany({ orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }] });

  return (
    <div className="max-w-4xl">
      <div className="flex items-end justify-between">
        <h1 className="font-display text-3xl text-maroon-600">Journal</h1>
        <Link href="/admin/blog/new">
          <Button size="sm" variant="primary">+ New post</Button>
        </Link>
      </div>

      <div className="mt-8 overflow-x-auto border border-ivory-300 bg-ivory-50">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-ivory-200 text-left text-xs uppercase tracking-wider text-ink-700">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ivory-300">
            {posts.map((p) => (
              <tr key={p.id} className="hover:bg-ivory-100">
                <td className="px-4 py-3">
                  <Link href={`/admin/blog/${p.id}`} className="text-maroon-600 hover:underline">{p.title}</Link>
                  <div className="text-xs text-ink-500">/blog/{p.slug}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={p.published ? 'text-green-700' : 'text-ink-500'}>
                    {p.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-ink-600">{p.publishedAt ? formatDate(p.publishedAt) : '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3">
                    <Link href={`/admin/blog/${p.id}`} className="text-xs text-maroon-600 hover:underline">Edit</Link>
                    <form action={deletePost}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="text-xs text-red-600 hover:underline">Delete</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {posts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-ink-500">
                  No posts yet. Write your first story.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

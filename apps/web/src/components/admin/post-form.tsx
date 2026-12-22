import Link from 'next/link';
import type { Post } from '@prisma/client';
import { Button } from '@/components/ui/button';
import { savePost } from '@/app/(admin)/admin/actions';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';

/** Date → value for <input type="datetime-local"> in local time. */
function dtLocal(d: Date | null | undefined) {
  if (!d) return '';
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

export function PostForm({ post }: { post?: Post }) {
  return (
    <form action={savePost} className="max-w-3xl space-y-5">
      {post && <input type="hidden" name="id" value={post.id} />}

      <label className={labelCls}>
        Title *
        <input name="title" required defaultValue={post?.title ?? ''} className={field} />
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelCls}>
          Slug
          <input name="slug" defaultValue={post?.slug ?? ''} placeholder="auto from title" className={field} />
        </label>
        <label className={labelCls}>
          Author
          <input name="author" defaultValue={post?.author ?? ''} placeholder="PYAR team" className={field} />
        </label>
      </div>

      <label className={labelCls}>
        Excerpt
        <textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ''} className={field} />
      </label>

      <label className={labelCls}>
        Cover image URL
        <input name="coverImage" defaultValue={post?.coverImage ?? ''} className={field} />
      </label>

      <label className={labelCls}>
        Body (Markdown) *
        <textarea name="bodyMarkdown" required rows={16} defaultValue={post?.bodyMarkdown ?? ''} className={`${field} font-mono`} />
        <span className="mt-1 block text-xs text-ink-500">
          Supports ## headings, **bold**, *italic*, - lists, &gt; quotes, [links](url), ![images](url), --- rules.
        </span>
      </label>

      <label className={labelCls}>
        Tags
        <input name="tags" defaultValue={post?.tags.join(', ') ?? ''} placeholder="styling, festive" className={field} />
        <span className="mt-1 block text-xs text-ink-500">Comma-separated.</span>
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelCls}>
          Meta title (SEO)
          <input name="metaTitle" defaultValue={post?.metaTitle ?? ''} className={field} />
        </label>
        <label className={labelCls}>
          Meta description (SEO)
          <input name="metaDescription" defaultValue={post?.metaDescription ?? ''} className={field} />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className={labelCls}>
          Publish date
          <input name="publishedAt" type="datetime-local" defaultValue={dtLocal(post?.publishedAt)} className={field} />
          <span className="mt-1 block text-xs text-ink-500">Leave blank to use now when first published.</span>
        </label>
        <label className="mt-7 flex items-center gap-2 text-sm text-ink-800">
          <input name="published" type="checkbox" defaultChecked={post?.published ?? false} className="h-4 w-4" />
          Published (visible on the site)
        </label>
      </div>

      <div className="flex gap-3 border-t border-ivory-300 pt-6">
        <Button type="submit" variant="primary">{post ? 'Save changes' : 'Create post'}</Button>
        <Link href="/admin/blog">
          <Button type="button" variant="ghost">Cancel</Button>
        </Link>
      </div>
    </form>
  );
}

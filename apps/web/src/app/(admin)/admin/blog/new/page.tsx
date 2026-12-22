import Link from 'next/link';
import { PostForm } from '@/components/admin/post-form';

export const dynamic = 'force-dynamic';

export default function NewPostPage() {
  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl text-maroon-600">New post</h1>
        <Link href="/admin/blog" className="text-sm text-maroon-600 hover:underline">← Back to Journal</Link>
      </div>
      <PostForm />
    </div>
  );
}

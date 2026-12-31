'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ReviewForm({ productId, signedIn }: { productId: string; signedIn: boolean }) {
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState('');

  if (state === 'done') return <p role="status" className="text-lg">Thank you. Your review will appear once we have checked it.</p>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return setError('Choose a star rating');
    const form = new FormData(e.currentTarget);
    setState('busy');
    setError('');
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        productId,
        rating,
        title: form.get('title') || undefined,
        body: form.get('body'),
        authorName: form.get('authorName') || undefined,
      }),
    });
    if (res.ok) return setState('done');
    setError((await res.json()).error ?? 'Your review could not be sent. Try again.');
    setState('idle');
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="font-display text-2xl text-ink-900">Write a review</h3>
      <div role="radiogroup" aria-label="Rating" className="flex">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onClick={() => setRating(n)} className="p-1">
            <Star className={`h-8 w-8 ${n <= rating ? 'fill-gold-400 text-gold-500' : 'text-ink-300'}`} />
          </button>
        ))}
      </div>
      {!signedIn && (
        <input name="authorName" required minLength={2} maxLength={80} aria-label="Your name" placeholder="Your name" className="w-full border border-ivory-400 bg-white px-4 py-3" />
      )}
      <input name="title" maxLength={80} aria-label="Review title" placeholder="Title (optional)" className="w-full border border-ivory-400 bg-white px-4 py-3" />
      <textarea name="body" required maxLength={1000} rows={4} aria-label="Your review" placeholder="How is the fit, fabric and colour?" className="w-full border border-ivory-400 bg-white px-4 py-3" />
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <Button disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Send review'}</Button>
    </form>
  );
}

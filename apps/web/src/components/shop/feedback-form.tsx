'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2.5 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-sm font-medium text-ink-800';

/** Public feedback form — no login. Submits to /api/feedback as multipart. */
export function FeedbackForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', { method: 'POST', body: new FormData(e.currentTarget) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? 'Could not send your feedback.');
      setDone(true);
      formRef.current?.reset();
      setFileName(null);
      router.refresh(); // pull the new entry into the list below
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your feedback.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="border border-green-300 bg-green-50 p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-600 text-white">
          <Check className="h-6 w-6" />
        </div>
        <p className="font-display text-xl text-ink-900">Thank you!</p>
        <p className="mt-1 text-sm text-ink-600">Your feedback has been shared below.</p>
        <button
          type="button"
          onClick={() => setDone(false)}
          className="mt-4 text-sm text-maroon-600 underline underline-offset-4"
        >
          Leave more feedback
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-4 border border-ivory-300 bg-ivory-50 p-6">
      <label className={labelCls}>
        Dress code(s) *
        <input
          name="dressCodes"
          required
          placeholder="e.g. AR001, KS014"
          className={field}
        />
        <span className="mt-1 block text-xs text-ink-500">
          The style code(s) printed on your tag or invoice. Separate multiple codes with a comma.
        </span>
      </label>

      <label className={labelCls}>
        Your feedback *
        <textarea
          name="body"
          required
          minLength={5}
          maxLength={2000}
          rows={4}
          placeholder="How was the fit, fabric and finish? What did you love?"
          className={field}
        />
      </label>

      <label className={labelCls}>
        Your name (optional)
        <input name="name" maxLength={120} placeholder="How should we credit you?" className={field} />
      </label>

      <div>
        <span className={labelCls}>Photo (optional)</span>
        <div className="mt-1 flex items-center gap-3">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 border border-maroon-600 px-3 py-2 text-sm font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100"
          >
            <Upload className="h-4 w-4" /> {fileName ? 'Change photo' : 'Add a photo'}
          </button>
          {fileName && (
            <span className="inline-flex items-center gap-1 text-xs text-ink-600">
              {fileName}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => {
                  if (fileRef.current) fileRef.current.value = '';
                  setFileName(null);
                }}
                className="text-ink-400 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          name="photo"
          accept="image/*"
          className="hidden"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
        <span className="mt-1 block text-xs text-ink-500">JPG, PNG or WebP · up to 8&nbsp;MB</span>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Sending…' : 'Share feedback'}
      </Button>
    </form>
  );
}

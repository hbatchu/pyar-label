'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, X } from 'lucide-react';
import { attachProductImages } from '@/app/(admin)/admin/actions';

/**
 * Upload product photos to S3 through /api/admin/upload.
 * - New-product form: pass `name` — the chosen URLs are written to a hidden
 *   field that createProduct reads.
 * - Existing product: pass `productId` — each upload is saved immediately.
 */
export function ProductImageUploader({
  name,
  productId,
  compact,
  initialUrls,
}: {
  name?: string;
  productId?: string;
  compact?: boolean;
  /** Pre-filled images (e.g. copied from an Instagram post). */
  initialUrls?: string[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [urls, setUrls] = useState<string[]>(initialUrls ?? []);
  const [urlDraft, setUrlDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function persist(added: string[]) {
    if (!productId || added.length === 0) return;
    startTransition(async () => {
      try {
        await attachProductImages(productId, added);
        setSavedMsg(`${added.length} photo${added.length === 1 ? '' : 's'} added`);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save images');
      }
    });
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    setSavedMsg(null);
    const added: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Upload failed');
        added.push(json.url as string);
      }
      setUrls((u) => [...u, ...added]);
      persist(added);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function addUrl() {
    const u = urlDraft.trim();
    if (!u) return;
    setUrls((prev) => [...prev, u]);
    setUrlDraft('');
    persist([u]);
  }

  function removeAt(i: number) {
    setUrls((u) => u.filter((_, idx) => idx !== i));
  }

  return (
    <div>
      {name && <input type="hidden" name={name} value={urls.join('\n')} />}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy || isPending}
          className="inline-flex items-center gap-2 border border-maroon-600 px-3 py-2 text-sm font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100 disabled:opacity-50"
        >
          <Upload className="h-4 w-4" />
          {busy ? 'Uploading…' : compact ? 'Photos' : 'Upload photos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
        {!compact && (
          <span className="text-xs text-ink-500">JPG, PNG or WebP · up to 8&nbsp;MB each</span>
        )}
      </div>

      {!compact && (
        <div className="mt-2 flex items-center gap-2">
          <input
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="…or paste an image URL"
            className="h-9 flex-1 border border-ivory-400 bg-white px-2 text-sm focus:border-maroon-600 focus:outline-none"
          />
          <button
            type="button"
            onClick={addUrl}
            className="h-9 border border-ivory-400 px-3 text-sm text-ink-800 hover:bg-ivory-200"
          >
            Add
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {savedMsg && <p className="mt-2 text-xs text-green-700">{savedMsg}</p>}

      {urls.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {urls.map((u, i) => (
            <div key={`${u}-${i}`} className="relative h-20 w-16 overflow-hidden border border-ivory-300 bg-ivory-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
              {!productId && (
                <button
                  type="button"
                  onClick={() => removeAt(i)}
                  aria-label="Remove image"
                  className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-ink-900/70 text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

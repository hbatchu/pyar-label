'use client';

import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';

/**
 * Single-image picker for admin forms. Uploads one photo to S3 through
 * /api/admin/upload and writes its URL into a hidden input named `name`, so the
 * surrounding server-action <form> receives it. Also accepts a pasted URL.
 */
export function ImageField({
  name,
  defaultUrl,
  label = 'Upload photo',
}: {
  name: string;
  defaultUrl?: string | null;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(defaultUrl ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Upload failed');
      setUrl(json.url as string);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <input type="hidden" name={name} value={url} />
      <div className="flex items-start gap-3">
        <div className="relative h-20 w-16 flex-shrink-0 overflow-hidden border border-ivory-300 bg-ivory-200">
          {url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setUrl('')}
                aria-label="Remove image"
                className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-ink-900/70 text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </>
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[10px] text-ink-400">No image</span>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="inline-flex items-center gap-2 border border-maroon-600 px-3 py-2 text-sm font-medium text-maroon-600 transition-colors hover:bg-maroon-600 hover:text-ivory-100 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {busy ? 'Uploading…' : label}
          </button>
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files)} />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="…or paste an image URL"
            className="block w-full border border-ivory-400 bg-white px-2 py-1.5 text-xs focus:border-maroon-600 focus:outline-none"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}

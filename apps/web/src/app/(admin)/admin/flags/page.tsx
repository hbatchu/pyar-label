import { getFlagsWithDefs } from '@/lib/flags';
import { toggleFlag } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminFlagsPage() {
  const flags = await getFlagsWithDefs();

  return (
    <div>
      <h1 className="font-display text-3xl text-maroon-600">Feature flags</h1>
      <p className="mt-1 text-sm text-ink-500">
        Turn features on or off instantly — no deploy needed. Changes take effect across the site within a moment.
      </p>

      <div className="mt-6 space-y-4">
        {flags.map((f) => (
          <div
            key={f.key}
            className="flex flex-col gap-4 border border-ivory-300 bg-ivory-50 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="max-w-2xl">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-xl text-ink-900">{f.label}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${
                    f.enabled ? 'bg-sage-100 text-sage-600' : 'bg-ivory-300 text-ink-700'
                  }`}
                >
                  {f.enabled ? 'On' : 'Off'}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-ink-700">{f.description}</p>
              <p className="mt-1 text-xs text-ink-500">
                Key: <code className="font-mono">{f.key}</code> · Default {f.default ? 'on' : 'off'}
              </p>
            </div>
            <form action={toggleFlag} className="flex-shrink-0">
              <input type="hidden" name="key" value={f.key} />
              <button
                className={`min-w-28 px-4 py-2 text-sm font-semibold transition-colors ${
                  f.enabled
                    ? 'border border-maroon-600 text-maroon-600 hover:bg-maroon-50'
                    : 'bg-maroon-600 text-ivory-100 hover:bg-maroon-700'
                }`}
              >
                {f.enabled ? 'Turn off' : 'Turn on'}
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}

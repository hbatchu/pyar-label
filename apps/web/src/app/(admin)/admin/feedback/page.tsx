import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { toggleFeedbackHidden, deleteFeedback } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminFeedbackPage() {
  const items = await prisma.feedback.findMany({ orderBy: { createdAt: 'desc' }, take: 300 });

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">Customer feedback</h1>
        <p className="mt-1 text-sm text-ink-600">
          Submitted from the public <span className="font-medium">/feedback</span> page. Entries appear there
          immediately. Hide one to take it off the page, or delete it permanently.
        </p>
      </div>

      {items.length === 0 ? (
        <p className="text-ink-600">No feedback yet.</p>
      ) : (
        <ul className="space-y-4">
          {items.map((f) => (
            <li
              key={f.id}
              className={`flex gap-4 border p-5 ${f.hidden ? 'border-ivory-300 bg-ivory-100 opacity-70' : 'border-ivory-300 bg-ivory-50'}`}
            >
              {f.photoUrl && (
                <div className="h-24 w-20 flex-shrink-0 overflow-hidden border border-ivory-300 bg-ivory-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.photoUrl} alt="" className="h-full w-full object-cover" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap gap-1.5">
                  {f.dressCodes.map((c) => (
                    <span key={c} className="rounded-full border border-gold-300 bg-white px-2 py-0.5 text-xs font-medium text-maroon-700">
                      {c}
                    </span>
                  ))}
                  {f.hidden && <span className="rounded-full bg-ivory-300 px-2 py-0.5 text-xs text-ink-700">Hidden</span>}
                </div>
                <p className="whitespace-pre-line text-ink-800">{f.body}</p>
                <p className="mt-2 text-sm text-ink-500">
                  {f.name ? <span className="font-medium text-ink-700">{f.name}</span> : 'Anonymous'}
                  <span className="mx-1.5">·</span>
                  {f.createdAt.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
                <div className="mt-3 flex gap-3">
                  <form action={toggleFeedbackHidden}>
                    <input type="hidden" name="id" value={f.id} />
                    <Button type="submit" variant="ghost" size="sm">{f.hidden ? 'Show' : 'Hide'}</Button>
                  </form>
                  <form action={deleteFeedback}>
                    <input type="hidden" name="id" value={f.id} />
                    <Button type="submit" variant="ghost" size="sm" className="text-red-600">Delete</Button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

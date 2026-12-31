import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ImageField } from '@/components/admin/image-field';
import { saveTestimonial, toggleTestimonial, deleteTestimonial } from '../actions';

export const dynamic = 'force-dynamic';

const field =
  'mt-1 block w-full border border-ivory-400 bg-white px-3 py-2 text-sm focus:border-maroon-600 focus:outline-none';
const labelCls = 'block text-xs font-medium text-ink-800';

type Row = Awaited<ReturnType<typeof prisma.testimonial.findMany>>[number];

function TestimonialForm({ t }: { t?: Row }) {
  return (
    <form action={saveTestimonial} className="border border-ivory-300 bg-ivory-50 p-5">
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Customer name *
          <input name="authorName" required minLength={2} maxLength={120} defaultValue={t?.authorName ?? ''} placeholder="Ananya R." className={field} />
        </label>
        <label className={labelCls}>
          Location
          <input name="location" maxLength={120} defaultValue={t?.location ?? ''} placeholder="Hyderabad" className={field} />
        </label>
        <label className={`${labelCls} sm:col-span-2`}>
          Quote *
          <textarea name="quote" required minLength={5} maxLength={1000} rows={3} defaultValue={t?.quote ?? ''} placeholder="The fabric and fit were beautiful…" className={field} />
        </label>
        <label className={labelCls}>
          Rating (1–5, optional)
          <input name="rating" type="number" min={1} max={5} defaultValue={t?.rating ?? ''} className={field} />
        </label>
        <label className={labelCls}>
          Sort order
          <input name="sortOrder" type="number" min={0} max={9999} defaultValue={t?.sortOrder ?? 0} className={field} />
        </label>
        <div className="sm:col-span-2">
          <span className={labelCls}>Photo (optional)</span>
          <div className="mt-1">
            <ImageField name="imageUrl" defaultUrl={t?.imageUrl ?? null} label="Upload photo" />
          </div>
        </div>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-ink-800">
        <input name="active" type="checkbox" defaultChecked={t ? t.active : true} className="h-4 w-4" />
        Show on the home page
      </label>
      <div className="mt-4 flex gap-3">
        <Button type="submit" variant="primary" size="sm">{t ? 'Save changes' : 'Add testimonial'}</Button>
        {t && (
          <>
            <form action={toggleTestimonial}>
              <input type="hidden" name="id" value={t.id} />
              <Button type="submit" variant="ghost" size="sm">{t.active ? 'Disable' : 'Enable'}</Button>
            </form>
            <form action={deleteTestimonial}>
              <input type="hidden" name="id" value={t.id} />
              <Button type="submit" variant="ghost" size="sm" className="text-red-600">Delete</Button>
            </form>
          </>
        )}
      </div>
    </form>
  );
}

export default async function AdminTestimonialsPage() {
  const testimonials = await prisma.testimonial.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-3xl text-maroon-600">Testimonials</h1>
        <p className="mt-1 text-sm text-ink-600">
          Customer quotes shown near the bottom of the home page. Lower sort numbers appear first.
        </p>
      </div>

      <TestimonialForm />

      {testimonials.length > 0 && (
        <div className="space-y-6">
          <h2 className="font-display text-xl text-maroon-600">Existing testimonials</h2>
          {testimonials.map((t) => (
            <div key={t.id}>
              <p className="mb-1 text-xs uppercase tracking-wider text-ink-500">{t.active ? '● Showing' : 'Hidden'}</p>
              <TestimonialForm t={t} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

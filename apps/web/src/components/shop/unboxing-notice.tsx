import { Video } from 'lucide-react';

/**
 * Prominent, bold notice shown after an order is placed (order page, thank-you
 * page) telling the customer that a 360° unboxing video is required to raise any
 * claim about a damaged / wrong / missing item. Mirrored in the confirmation email.
 */
export function UnboxingNotice() {
  return (
    <div className="rounded-md border-2 border-maroon-600 bg-maroon-600/[0.06] p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-maroon-600 text-ivory-100">
          <Video className="h-5 w-5" />
        </span>
        <div>
          <p className="font-display text-lg font-bold uppercase tracking-wide text-maroon-600">
            Record a 360° unboxing video
          </p>
          <p className="mt-1 text-sm font-semibold text-ink-900">
            A continuous 360° video of you opening the <span className="underline">sealed</span> package is{' '}
            <span className="text-maroon-600">mandatory</span> for any package issue.
          </p>
          <p className="mt-1 text-sm text-ink-700">
            If your parcel arrives damaged, tampered, or with a wrong/missing item, we can only process a refund or
            replacement when you share this video. Please start filming <strong>before</strong> breaking the seal and
            show all sides of the package.
          </p>
        </div>
      </div>
    </div>
  );
}

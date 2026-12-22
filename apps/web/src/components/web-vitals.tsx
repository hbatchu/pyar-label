'use client';

import { useReportWebVitals } from 'next/web-vitals';

type Gtag = (command: string, event: string, params: Record<string, unknown>) => void;

/** Reports Core Web Vitals (LCP, CLS, INP, FCP, TTFB) to Google Analytics. */
export function WebVitals() {
  useReportWebVitals((metric) => {
    const gtag = (window as unknown as { gtag?: Gtag }).gtag;
    if (!gtag) return;
    gtag('event', metric.name, {
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      metric_id: metric.id,
      metric_value: metric.value,
      metric_rating: metric.rating,
      non_interaction: true,
    });
  });
  return null;
}

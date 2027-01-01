export const WHATSAPP_NUMBER = '918639227298';
export const WHATSAPP_DISPLAY = '+91 86392 27298';
export const YOUTUBE_URL = 'https://www.youtube.com/@PYARTheEthnicLabel';
export const INSTAGRAM_HANDLE = 'pyar_theethniclabel';
export const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;

/** Public WhatsApp community / broadcast invite link, set per environment. */
export const WHATSAPP_COMMUNITY_URL =
  process.env.NEXT_PUBLIC_WHATSAPP_COMMUNITY_URL ?? '';

export const whatsappLink = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

/**
 * Garment types offered when adding a product in admin ("dress code").
 * Each maps to an existing storefront collection/category handle so the
 * product shows up on the right collection page automatically.
 */
export const DRESS_TYPES = [
  { label: 'Kurta Set', handle: 'kurta-sets' },
  { label: 'Dress', handle: 'dresses' },
  { label: 'Co-Ord Set', handle: 'co-ord-sets' },
  { label: 'Anarkali', handle: 'anarkalis' },
  { label: 'Saree', handle: 'sarees' },
  { label: 'Lehenga', handle: 'lehengas' },
] as const;

export const NAV = [
  { label: 'New Arrivals', href: '/collections/new-arrivals' },
  { label: 'Kurta Sets', href: '/collections/kurta-sets' },
  { label: 'Dresses', href: '/collections/dresses' },
  { label: 'Co-Ord Sets', href: '/collections/co-ord-sets' },
  { label: 'Anarkalis', href: '/collections/anarkalis' },
  { label: 'Sarees', href: '/collections/sarees' },
  { label: 'Lehengas', href: '/collections/lehengas' },
];

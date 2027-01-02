import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Boxes,
  Star,
  Ticket,
  Megaphone,
  Newspaper,
  ToggleLeft,
  Quote,
  MessageSquare,
  Gift,
  Instagram,
  Image as ImageIcon,
} from 'lucide-react';

/**
 * Admin navigation items. Kept in a server-safe module (NO 'use client') so the
 * server AdminLayout can map over it directly. If this lived in the client
 * admin-nav.tsx, importing it into a Server Component would turn it into a client
 * reference and `.map()` would throw at render time.
 */
export const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/instagram', label: 'Instagram', icon: Instagram },
  { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { href: '/admin/homepage', label: 'Home Banner', icon: ImageIcon },
  { href: '/admin/banners', label: 'Sale Banner', icon: Megaphone },
  { href: '/admin/blog', label: 'Journal', icon: Newspaper },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/testimonials', label: 'Testimonials', icon: Quote },
  { href: '/admin/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/admin/giveaway', label: 'Giveaway', icon: Gift },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/flags', label: 'Feature flags', icon: ToggleLeft },
];

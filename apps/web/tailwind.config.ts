import type { Config } from 'tailwindcss';

/**
 * Pyar — brand tokens
 * Derived from the logo: ivory field, maroon wordmark, antique-gold accents,
 * blush-pink lotus, sage-green leaves.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  darkMode: 'class',
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1rem', md: '2rem', xl: '3rem' },
      screens: { '2xl': '1440px' },
    },
    extend: {
      colors: {
        // Primary brand
        maroon: {
          50:  '#FBF0F1',
          100: '#F3D6D9',
          200: '#E6ADB3',
          300: '#D07680',
          400: '#A93A47',
          500: '#7A1428', // wordmark
          600: '#6B0F1A', // primary
          700: '#5A0A14', // deep
          800: '#3F060E',
          900: '#260308',
        },
        // Metallic accent
        gold: {
          50:  '#FAF5E8',
          100: '#F1E5BF',
          200: '#E3CB84',
          300: '#D4AF37', // soft gold
          400: '#C9A449', // frame gold
          500: '#B8860B',
          600: '#8A6508',
          700: '#5D4506',
        },
        // Lotus blush
        blush: {
          50:  '#FCF1F2',
          100: '#F6DADC',
          200: '#EDBBBE',
          300: '#E8B4B8',
          400: '#D4A5A5',
          500: '#B98286',
        },
        // Leaves
        sage: {
          50:  '#F2F4EF',
          100: '#DFE4D7',
          200: '#BCC6AE',
          300: '#95A484',
          400: '#7A8471',
          500: '#4A5D3A',
        },
        // Neutrals — paper + ink
        ivory: {
          50:  '#FEFCF7',
          100: '#FBF4E6',  // page bg
          200: '#F5EBD6',  // card bg
          300: '#EDE0C2',
          400: '#DCCBA3',
        },
        ink: {
          900: '#2A1F1A', // body text
          800: '#3D2E27',
          700: '#5C4A42',
          500: '#8A7A72',
          300: '#B8ACA3',
        },
      },
      fontFamily: {
        // Loaded via next/font in layout.tsx
        display: ['var(--font-display)', 'serif'],
        serif:   ['var(--font-display)', 'serif'],
        sans:    ['var(--font-sans)',    'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['clamp(2.5rem, 5vw, 4.5rem)', { lineHeight: '1.05', letterSpacing: '-0.015em' }],
        'display-lg': ['clamp(2rem, 3.5vw, 3rem)',   { lineHeight: '1.1',  letterSpacing: '-0.01em'  }],
      },
      boxShadow: {
        'soft':     '0 1px 2px rgba(42,31,26,0.04), 0 4px 16px rgba(42,31,26,0.06)',
        'elevated': '0 4px 8px rgba(42,31,26,0.06), 0 16px 48px rgba(42,31,26,0.10)',
        'gold':     '0 0 0 1px rgba(201,164,73,0.4), 0 6px 20px rgba(201,164,73,0.15)',
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #D4AF37 0%, #C9A449 50%, #B8860B 100%)',
        'ivory-grain':
          'radial-gradient(rgba(201,164,73,0.06) 1px, transparent 1px), radial-gradient(rgba(107,15,26,0.04) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grain': '24px 24px, 48px 48px',
      },
      borderRadius: {
        'sari': '0.125rem 1rem 0.125rem 1rem',
      },
      animation: {
        'fade-up':    'fade-up 0.6s ease-out',
        'shimmer':    'shimmer 2.5s linear infinite',
        'float':      'float 6s ease-in-out infinite',
        'cart-pop':   'cart-pop 0.4s cubic-bezier(0.18,0.89,0.32,1.28)',
        'cart-bump':  'cart-bump 0.55s ease',
      },
      keyframes: {
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'cart-pop': {
          '0%':   { opacity: '0', transform: 'translateY(10px) scale(0.85)' },
          '60%':  { opacity: '1', transform: 'translateY(0) scale(1.04)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'cart-bump': {
          '0%, 100%': { transform: 'scale(1) rotate(0deg)' },
          '25%':      { transform: 'scale(1.25) rotate(-8deg)' },
          '50%':      { transform: 'scale(1.12) rotate(8deg)' },
          '75%':      { transform: 'scale(1.18) rotate(-4deg)' },
        },
        'shimmer': {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;

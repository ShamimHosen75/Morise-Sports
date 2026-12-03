import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    screens: { sm: '390px', md: '768px', lg: '1024px', xl: '1440px', '2xl': '1920px' },
    extend: {
      colors: {
        navy: { DEFAULT: '#071526', raised: '#0D2340', surface: '#243247', deep: '#040D18' },
        lime: { DEFAULT: '#C6FF32', hover: '#B4F01A' },
        cyan: { DEFAULT: '#00CFEA', ink: '#0E7490' },
        wa: '#25D366',
        bg: v('bg'),
        surface: v('surface'),
        'surface-2': v('surface-2'),
        fg: v('fg'),
        muted: v('muted'),
        line: v('line'),
        accent: v('accent'),
        link: v('link'),
        danger: v('danger'),
        success: v('success'),
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'Anton', 'Impact', 'sans-serif'],
        body: ['Manrope', '"Hind Siliguri"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { chip: '6px', btn: '8px', opt: '10px', card: '14px', panel: '20px' },
      boxShadow: {
        e1: '0 10px 30px rgba(7,21,38,.25)',
      },
      transitionTimingFunction: { ui: 'cubic-bezier(.2,.8,.2,1)' },
      maxWidth: { page: '1376px', wide: '1520px' },
    },
  },
  plugins: [],
} satisfies Config;

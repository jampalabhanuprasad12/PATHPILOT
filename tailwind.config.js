/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#070A14', 900: '#0B1020', 800: '#121930', 700: '#1B2542' },
        // 500/450 are darkened so white button text clears WCAG AA (4.5:1);
        // 400 stays bright for accent text on the near-black canvas.
        electric: { 300: '#8FB0FF', 400: '#5B8CFF', 450: '#3A6BEB', 500: '#2F5FE0', 600: '#2856D8' },
        violet: { 400: '#A78BFA', 500: '#8B5CF6' },
        cyan: { 400: '#4DD8E8' },
        mint: { 400: '#4ADE9B' },
        // WCAG AA: default slate-500/600 are too dim on PathPilot's near-black canvas.
        slate: {
          50: '#F8FAFC', 100: '#F1F5F9', 200: '#E2E8F0',
          300: '#CBD5E1', 400: '#A7B2CC', 500: '#8B97B5', 600: '#7A86A2',
          700: '#5B6680', 800: '#3D465C', 900: '#242C3E', 950: '#151B29',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 24px 70px -30px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,255,255,.06)',
        glow: '0 0 0 1px rgba(91,140,255,.22), 0 18px 50px -20px rgba(59,110,246,.35)',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        sheen: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: { float: 'float 6s ease-in-out infinite', sheen: 'sheen 8s linear infinite' },
    },
  },
  plugins: [],
};

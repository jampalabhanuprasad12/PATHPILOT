/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#070A14', 900: '#0B1020', 800: '#121930', 700: '#1B2542' },
        electric: { 400: '#5B8CFF', 500: '#3B6EF6', 600: '#2856D8' },
        violet: { 400: '#A78BFA', 500: '#8B5CF6' },
        cyan: { 400: '#4DD8E8' },
        mint: { 400: '#4ADE9B' },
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

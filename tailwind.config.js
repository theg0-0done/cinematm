/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      keyframes: {
        slideFade: {
          '0%': { opacity: '0', transform: 'scale(1.05)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        slideFade: 'slideFade 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
        fadeIn: 'fadeIn 1s ease-out',
      },
    },
  },
  plugins: [],
  // hover: styles only apply on devices that can hover, so they don't stick after a tap on phones
  future: {
    hoverOnlyWhenSupported: true,
  },
}


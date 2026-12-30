/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: { DEFAULT: '#24101b', light: '#3d1c2d' }, // text and dark sections
        powder: { DEFAULT: '#ead9dc', light: '#f7f0f1' }, // soft fills
        lacquer: { DEFAULT: '#b3123a', dark: '#8c0d2d' }, // the one accent
        mute: '#6d5661', // secondary text on white or powder
        line: '#dccbd0', // hairlines on light
      },
      fontFamily: {
        display: ['var(--font-display)', 'Didot', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      maxWidth: { page: '80rem' },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    {
      pattern: /^(bg|text|border)-(slate|gray|red|orange|yellow|green|emerald|blue|indigo|purple|pink)-(50|100|200|300|400|500|600|700|800|900)$/,
    },
    {
      pattern: /^(from|to)-(purple|indigo|blue|sky)-(500|600|700)$/,
    },
    'bg-gradient-to-r',
    'text-white',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#EAF4FF',
          100: '#D4E8FE',
          200: '#B0D5FD',
          300: '#7DBDFA',
          400: '#45A1F5',
          500: '#2583E8',
          600: '#1769D2',
          700: '#1252A8',
          800: '#104488',
          900: '#123B70',
          950: '#0B2447',
        },
        brand: {
          dark: '#1769D2',
          primary: '#2583E8',
          light: '#EAF4FF',
          surface: '#F7FAFE',
          card: '#FFFFFF',
          teal: '#21B89A',
          orange: '#FFA43B',
          navy: '#172B4D',
          muted: '#64748B',
          border: '#E2EAF4',
        },
        teal: {
          50: '#E6F9F5',
          100: '#C2F1E7',
          500: '#21B89A',
          600: '#179B81',
          700: '#137E69',
        },
        amber: {
          50: '#FFF8EE',
          100: '#FEEDD6',
          500: '#FFA43B',
          600: '#EA8B22',
          700: '#C67115',
        }
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'Inter', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(23, 43, 77, 0.04), 0 2px 8px 0 rgba(37, 131, 232, 0.04)',
        'card-hover': '0 4px 12px 0 rgba(23, 43, 77, 0.08), 0 8px 24px 0 rgba(37, 131, 232, 0.08)',
        'elevated': '0 10px 30px -5px rgba(23, 43, 77, 0.08), 0 20px 40px -15px rgba(37, 131, 232, 0.12)',
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
};

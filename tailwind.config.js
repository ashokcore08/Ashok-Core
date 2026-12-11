/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060E1F',
          900: '#0B1933',
          800: '#102448',
          700: '#173363',
          600: '#1E4380',
        },
        royal: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
        },
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        surface: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(11, 25, 51, 0.06), 0 1px 4px -1px rgba(11, 25, 51, 0.04)',
        'card-hover': '0 14px 30px -8px rgba(11, 25, 51, 0.12), 0 4px 10px -2px rgba(37, 99, 235, 0.08)',
        nav: '0 4px 20px -4px rgba(11, 25, 51, 0.08)',
      },
    },
  },
  plugins: [],
};

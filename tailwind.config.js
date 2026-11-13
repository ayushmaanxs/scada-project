/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        apple: {
          bg: '#ffffff',
          canvas: '#f5f5f7',
          surface: '#ffffff',
          text: '#1d1d1f',
          muted: '#6e6e73',
          subtle: '#86868b',
          divider: '#d2d2d7',
          rowDivider: '#f0f0f2',
          hoverRow: '#fafafc',
          blue: '#0071e3',
          blueHover: '#0077ed',
          blueTint: 'rgba(0, 113, 227, 0.06)',
          cardDark: '#1d1d1f',
          panelDark: '#1c1c1e',
          success: '#34c759',
          error: '#ff3b30',
          track: '#e5e5ea',
        },
      },
      fontFamily: {
        sans: [
          '"SF Pro Display"',
          '"SF Pro Text"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Inter"',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
        mono: [
          '"SF Mono"',
          '"JetBrains Mono"',
          'ui-monospace',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      borderRadius: {
        'apple-sm': '12px',
        'apple-md': '20px',
        'apple-lg': '28px',
        'apple-pill': '980px',
      },
      letterSpacing: {
        'tight-apple': '-0.025em',
      },
    },
  },
  plugins: [],
}

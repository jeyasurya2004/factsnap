/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Core palette (HSL)
        background: 'hsl(240, 10%, 4%)',
        foreground: 'hsl(0, 0%, 98%)',
        primary: 'hsl(0, 65%, 45%)', // dark red (brand visuals)
        accent: 'hsl(0, 84%, 60%)',  // bright red (interactive)
        card: 'hsl(240, 10%, 7%)',
        border: 'hsl(240, 5%, 15%)',
        text: 'hsl(0, 0%, 98%)',
        textMuted: '#B3B3B3'
      },
      boxShadow: {
        glow: '0 0 20px rgba(255,0,51,0.6), 0 0 40px rgba(255,0,51,0.3)'
      },
      fontFamily: {
        montserrat: ['Montserrat', 'ui-sans-serif', 'system-ui'],
        inter: ['Inter', 'ui-sans-serif', 'system-ui']
      }
    }
  },
  plugins: []
}

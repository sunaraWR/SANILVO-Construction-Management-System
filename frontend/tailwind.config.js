// Shared ramps for public pages and staff tools.
const ink = {
  50:'#faf9f5', 100:'#f2f1fa', 200:'#e3e2f0', 300:'#cfcee2',
  400:'#b5b4ce', 500:'#85849e', 600:'#565575', 700:'#43416a',
  800:'#302e5b', 900:'#22204c', 950:'#14132f',
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        slate: ink,
        stone: ink,
        sanilvo: {
          50:'#effaf3', 100:'#d8f1e1', 200:'#c6ead4', 300:'#b6dec7',
          400:'#85c4a3', 500:'#397961', 600:'#306651', 700:'#275340',
          800:'#203f37', 900:'#19332d', 950:'#11241e',
        },
        amber: {
          50:'#fffaf0', 100:'#fff2d1', 200:'#f8e2ab', 300:'#f2d48b',
          400:'#edca7b', 500:'#e3bd69', 600:'#ce9e41', 700:'#88611e',
          800:'#674919', 900:'#483212', 950:'#30200b',
        },
        accent: { gold:'#e3bd69', slate:ink[900] },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['DM Sans', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

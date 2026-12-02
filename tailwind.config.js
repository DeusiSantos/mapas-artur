const color = (name) => `hsl(var(--ma-${name}) / <alpha-value>)`;
const pair = (name) => ({ DEFAULT: color(name), foreground: color(`${name}-foreground`) });

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{ts,tsx}'],
  // tudo fica limitado a .ma-root para não colidir com o CSS do projecto de destino
  important: '.ma-root',
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        border: color('border'),
        input: color('border'),
        ring: color('primary'),
        card: pair('card'),
        popover: pair('card'),
        primary: pair('primary'),
        muted: pair('muted'),
        accent: pair('accent'),
        success: pair('success'),
        warning: pair('warning'),
        destructive: pair('destructive'),
        info: pair('info'),
      },
      fontFamily: { display: ['var(--ma-font-display)'] },
      borderRadius: { lg: 'var(--ma-radius)', md: 'calc(var(--ma-radius) - 2px)', sm: 'calc(var(--ma-radius) - 4px)' },
    },
  },
};

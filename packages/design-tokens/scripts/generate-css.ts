import * as fs from 'fs';
import * as path from 'path';
import { base, colors } from '../src/colors';
import { typography, webTypography } from '../src/typography';
import { durations } from '../src/durations';

// Helper to convert hex to HSL (Tailwind format: "H S% L%")
function hexToHsl(hex: string): string {
  if (
    hex.startsWith('var(') ||
    hex.startsWith('rgba(') ||
    hex.startsWith('rgb(') ||
    hex.startsWith('hsl(') ||
    hex.startsWith('hsla(') ||
    hex === 'transparent' ||
    hex === 'currentColor'
  ) {
    return hex;
  }
  
  hex = hex.replace(/^#/, '');
  
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  h = Math.round(h * 360 * 10) / 10;
  s = Math.round(s * 100 * 10) / 10;
  l = Math.round(l * 100 * 10) / 10;

  return `${h} ${s}% ${l}%`;
}

// Only app-specific differences belong here. Native semantic colors stay concrete.
const adminInk = '222.2 84% 4.9%';
const themes = {
  web: {
    light: {
      'foreground-tertiary': '215.4 16.3% 38%',
      'foreground-subtle': '215.4 16.3% 38%',
      'sidebar': 'var(--background)',
      'sidebar-foreground': 'var(--foreground)',
      'sidebar-primary': 'var(--primary)',
      'sidebar-primary-foreground': 'var(--primary-foreground)',
      'sidebar-accent': 'var(--accent)',
      'sidebar-accent-foreground': 'var(--foreground)',
      'sidebar-border': 'var(--border)',
      'sidebar-ring': 'var(--primary)',
      'chart-1': 'var(--primary)',
      'chart-2': 'var(--success)',
      'chart-3': 'var(--foreground)',
      'chart-4': '258.3 89.5% 66.3%',
      'chart-5': 'var(--warning)',
      'link': 'var(--primary)',
      'link-dark': 'var(--primary-hover)',
      'link-foreground': 'var(--primary-foreground)',
      'chat-on-action': base.white,
      'chat-viewer': base.slate[950],
      'chat-viewer-text': base.slate[50],
      'chat-viewer-panel': base.slate[900],
      'chat-attachment-border': 'rgba(17, 24, 39, 0.08)',
      'chat-attachment': 'rgba(255, 255, 255, 0.5)',
      'chat-attachment-hover': 'rgba(255, 255, 255, 0.72)',
      'chat-timestamp': 'rgba(255, 255, 255, 0.75)',
      'chat-receipt': 'rgba(255, 255, 255, 0.85)',
      'chat-receipt-read': 'rgba(255, 255, 255, 0.9)',
      'chat-viewer-border': 'rgba(148, 163, 184, 0.35)',
      'chat-viewer-control': 'rgba(15, 23, 42, 0.75)',
      'chat-viewer-control-hover': 'rgba(30, 41, 59, 0.92)',
      'chat-menu-shadow': 'rgba(0, 0, 0, 0.1)',
      'chat-feedback-shadow': 'rgba(0, 0, 0, 0.2)',
      'chat-shadow': 'rgba(0, 0, 0, 0.03)',
      'chat-hover-shadow': 'rgba(0, 0, 0, 0.06)',
      'chat-input-ring': 'rgba(37, 99, 235, 0.12)',
      'chat-send-shadow': 'rgba(37, 99, 235, 0.2)',
      'chat-spinner-track': 'rgba(255, 255, 255, 0.35)',
      'chat-search-ring': 'rgba(37, 99, 235, 0.1)',
      'chat-bubble-shadow': 'rgba(37, 99, 235, 0.15)',
      'chat-surface': base.white,
      'chat-surface-subtle': base.slate[50],
      'chat-surface-hover': base.slate[100],
      'chat-text-primary': base.slate[900],
      'chat-text-secondary': base.slate[700],
      'chat-text-muted': base.slate[500],
      'chat-text-subtle': base.slate[400],
      'chat-border': base.slate[200],
      'chat-border-subtle': base.slate[100],
      'chat-action': base.brand[600],
      'chat-action-bg': base.brand[50],
      'chat-action-hover': base.brand[700],
      'chat-success': base.success,
      'chat-success-bg': '#f0fdf4',
      'chat-success-text': '#166534',
      'chat-danger': '#ef4444',
      'chat-danger-bg': '#fef2f2',
      'chat-danger-border': '#fecaca',
      'chat-danger-text': '#b91c1c',
      'chat-warning': base.warning,
      'chat-warning-bg': '#fffbeb',
      'chat-warning-border': '#fde68a',
      'chat-warning-text': '#92400e',
    },
    dark: {
      'sidebar': 'var(--background)',
      'sidebar-foreground': 'var(--foreground)',
      'sidebar-primary': hexToHsl(colors.semantic.dark.primary),
      'sidebar-primary-foreground': '0 0% 100%',
      'sidebar-accent': 'var(--accent)',
      'sidebar-accent-foreground': 'var(--foreground)',
      'sidebar-border': 'var(--accent)',
      'sidebar-ring': hexToHsl(colors.semantic.dark.primary),
      'foreground-secondary': 'var(--inverse-subtle)',
      'foreground-tertiary': 'var(--muted-foreground)',
      'foreground-subtle': 'var(--muted-foreground)',
      'link': 'var(--primary-hover)',
      'link-dark': 'var(--link)',
      'link-foreground': 'var(--background)',
      'primary-foreground': 'var(--background)',
      'primary': 'var(--primary-hover)',
      'chart-1': '142.1 70% 50%',
      'chart-2': '188.7 94.5% 50%',
      'chart-3': '258.3 89.5% 70%',
      'chart-4': '158.1 84.4% 50%',
      'chart-5': '37.7 92.1% 50%',
      'chat-surface': base.slate[900],
      'chat-surface-subtle': base.slate[800],
      'chat-surface-hover': base.slate[800],
      'chat-text-primary': base.slate[50],
      'chat-text-secondary': base.slate[300],
      'chat-text-muted': base.slate[400],
      'chat-text-subtle': base.slate[500],
      'chat-border': base.slate[700],
      'chat-border-subtle': base.slate[800],
      'chat-action': base.brand[500],
      'chat-action-bg': 'rgba(59, 130, 246, 0.15)',
      'chat-action-hover': base.brand[400],
      'chat-success': '#22c55e',
      'chat-success-bg': 'rgba(34, 197, 94, 0.15)',
      'chat-success-text': '#4ade80',
      'chat-danger': '#f87171',
      'chat-danger-bg': 'rgba(239, 68, 68, 0.15)',
      'chat-danger-border': 'rgba(239, 68, 68, 0.3)',
      'chat-danger-text': '#fca5a5',
      'chat-warning': '#f59e0b',
      'chat-warning-bg': 'rgba(245, 158, 11, 0.15)',
      'chat-warning-border': 'rgba(245, 158, 11, 0.3)',
      'chat-warning-text': '#fcd34d',
    },
  },
  admin: {
    light: {
      'foreground': adminInk,
      'card-foreground': adminInk,
      'popover-foreground': adminInk,
      'foreground-secondary': '215.4 25% 26.7%',
      'foreground-tertiary': '215.3 19.3% 34.5%',
      'foreground-subtle': '215.4 16.3% 40%',
    },
    dark: {
      'background': adminInk,
      'card': adminInk,
      'popover': adminInk,
      'primary-foreground': adminInk,
      'destructive': '0 62.8% 30.6%',
      'ring': hexToHsl(colors.semantic.dark.primary),
      'foreground-secondary': '215 20.2% 75.1%',
      'foreground-tertiary': '215 20.2% 65.1%',
      'foreground-subtle': '215 20.2% 45.1%',
    },
  },
} as const;

export function generateCss(app?: keyof typeof themes) {
  let css = `/* GENERATED FILE - DO NOT EDIT MANUALLY */\n`;
  css += `/* Source: @esparex/design-tokens */\n\n`;
  
  css += `:root {\n`;
  
  css += `    /* Canonical Typography Scale (SSOT) */\n`;
  for (const [key, [size]] of Object.entries(typography.fontSizes)) {
    css += `    --text-${key}: ${size};\n`;
  }
  css += `\n`;

  css += `    /* Canonical Typography Weights (SSOT) */\n`;
  for (const [key, weight] of Object.entries(typography.fontWeights)) {
    css += `    --font-weight-${key}: ${weight};\n`;
  }
  css += `\n`;

  for (const [key, value] of Object.entries(webTypography.lineHeight)) {
    css += `    --leading-${key}: ${value};\n`;
  }
  css += `    --tracking-wider: ${webTypography.letterSpacing.wider};\n`;

  css += `    /* Durations (SSOT) */\n`;
  for (const [key, value] of Object.entries(durations)) {
    css += `    --duration-${key}: ${value};\n`;
  }
  css += `\n`;

  for (const mode of ['light', 'dark'] as const) {
    if (mode === 'dark') css += '.dark {\n';
    const values = Object.fromEntries(
      Object.entries(colors.semantic[mode]).map(([name, value]) => [name, hexToHsl(value)]),
    );
    if (app) Object.assign(values, themes[app][mode]);
    for (const [name, value] of Object.entries(values)) css += `    --${name}: ${value};\n`;
    if (mode === 'light') css += '    --radius: 0.5rem;\n';
    css += '}\n';
  }
  return css;
}

if (require.main === module) {
  const distDir = path.join(__dirname, '../dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }
  
  fs.writeFileSync(path.join(distDir, 'css-variables.css'), generateCss());
  for (const app of ['web', 'admin'] as const) {
    fs.writeFileSync(path.join(distDir, app + '.css'), generateCss(app));
  }
}

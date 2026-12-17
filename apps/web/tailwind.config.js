let typography;
try {
  ({ typography } = require("@esparex/design-tokens"));
} catch {
  ({ typography } = require("../../packages/design-tokens/src"));
}

const config = {
	content: [
		"./src/**/*.{js,ts,jsx,tsx}",
		"!./src/**/__tests__/**",
		"!./src/**/*.{spec,test}.{js,ts,jsx,tsx}",
		"../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
		"!../../packages/ui/src/**/__tests__/**",
		"!../../packages/ui/src/**/*.{spec,test}.{js,ts,jsx,tsx}",
	],
	darkMode: ["class"],
	theme: {
		extend: {
			fontFamily: typography.fonts,
			fontSize: {
				...typography.fontSizes,
				// Standard Tailwind scale harmonization mapped to canonical design tokens
				xs: typography.fontSizes.caption,      // 12px / 0.75rem (lineHeight: 1.4)
				sm: typography.fontSizes.small,        // 13px / 0.8125rem (lineHeight: 1.5)
				base: typography.fontSizes.body,       // 14px / 0.875rem (lineHeight: 1.55)
				'body-lg': typography.fontSizes['body-lg'], // 16px / 1rem (lineHeight: 1.5)
				lg: typography.fontSizes.h4,           // 18px / 1.125rem (lineHeight: 1.4)
				xl: typography.fontSizes.h3,           // 20px / 1.25rem (lineHeight: 1.35)
				'2xl': typography.fontSizes.h2,        // 24px / 1.5rem (lineHeight: 1.3)
				'3xl': typography.fontSizes.h1,        // 30px / 1.875rem (lineHeight: 1.25)
				'4xl': typography.fontSizes.display,   // 36px / 2.25rem (lineHeight: 1.2)
			},
			fontWeight: typography.fontWeights,
			colors: {
				link: {
					DEFAULT: 'hsl(var(--link))',
					dark: 'hsl(var(--link-dark))',
					foreground: 'hsl(var(--link-foreground))',
				},
				/* Extended foreground tokens (fills gap between foreground ↔ muted-foreground) */
				'foreground-secondary': 'hsl(var(--foreground-secondary))',  /* ≈ slate-700 */
				'foreground-tertiary': 'hsl(var(--foreground-tertiary))',    /* ≈ slate-600 */
				'foreground-subtle': 'hsl(var(--foreground-subtle))',        /* ≈ slate-400 */
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					dark: 'hsl(var(--destructive-dark))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'var(--sidebar)',
					foreground: 'var(--sidebar-foreground)',
					primary: 'var(--sidebar-primary)',
					'primary-foreground': 'var(--sidebar-primary-foreground)',
					accent: 'var(--sidebar-accent)',
					'accent-foreground': 'var(--sidebar-accent-foreground)',
					border: 'hsl(var(--sidebar-border))',
					ring: 'var(--sidebar-ring)'
				},
				chart: {
					'1': 'hsl(var(--chart-1))',
					'2': 'hsl(var(--chart-2))',
					'3': 'hsl(var(--chart-3))',
					'4': 'hsl(var(--chart-4))',
					'5': 'hsl(var(--chart-5))'
				},
				success: {
					DEFAULT: 'hsl(var(--success))',
					dark: 'hsl(var(--success-dark))',
					foreground: 'hsl(var(--success-foreground))'
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))',
					subtle: 'hsl(var(--warning-subtle))',
					dark: 'hsl(var(--warning-dark))'
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				shake: {
					'0%, 100%': { transform: 'translateX(0)' },
					'25%': { transform: 'translateX(-4px)' },
					'50%': { transform: 'translateX(4px)' },
					'75%': { transform: 'translateX(-4px)' },
				}
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
}

export default config;

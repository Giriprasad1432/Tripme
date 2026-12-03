import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#173F35",
          50: "#EEF5F2",
          100: "#D5E6DF",
          200: "#ACCDC0",
          300: "#7CB09D",
          400: "#4F8F79",
          500: "#32705D",
          600: "#245748",
          700: "#173F35",
          800: "#112F27",
          900: "#0B1F1A",
        },
        sand: {
          DEFAULT: "#D9A86C",
          50: "#FBF6EF",
          100: "#F6EBD9",
          200: "#EDD6B2",
          300: "#E3BE88",
          400: "#D9A86C",
          500: "#C78E4A",
          600: "#A87035",
          700: "#825529",
        },
        cream: {
          DEFAULT: "#F5F1E8",
          50: "#FCFBF8",
          100: "#F5F1E8",
          200: "#EAE2D0",
          300: "#DDD0B5",
        },
        ocean: {
          DEFAULT: "#327D8B",
          50: "#EFF7F9",
          100: "#D7ECF0",
          200: "#B0D9E1",
          300: "#7EC0CE",
          400: "#4EA1B2",
          500: "#327D8B",
          600: "#276470",
          700: "#1E4D57",
        },
        ink: {
          DEFAULT: "#1C2925",
          muted: "#51635D",
          subtle: "#73857F",
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      fontFamily: {
        heading: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-dm-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(23, 63, 53, 0.06), 0 2px 6px -1px rgba(23, 63, 53, 0.04)",
        elevated: "0 12px 32px -4px rgba(23, 63, 53, 0.10), 0 4px 12px -2px rgba(23, 63, 53, 0.05)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;

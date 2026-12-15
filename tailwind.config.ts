import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // 토스 디자인 시스템(TDS) 계열 팔레트
        brand: {
          DEFAULT: "#3182F6",
          700: "#1957C2",
          600: "#2272EB",
          500: "#3182F6",
          100: "#D6E7FF",
          50: "#E8F3FF",
        },
        ink: {
          DEFAULT: "#191F28",
          2: "#333D4B",
          muted: "#6B7684",
          faint: "#8B95A1",
        },
        grey: {
          50: "#F9FAFB",
          100: "#F2F4F6",
          200: "#E5E8EB",
          300: "#D1D6DB",
          400: "#B0B8C1",
          500: "#8B95A1",
        },
        positive: "#00B368",
        negative: "#F04452",
        canvas: "#F2F4F6",
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Pretendard",
          "Pretendard Variable",
          "Noto Sans KR",
          "Malgun Gothic",
          "맑은 고딕",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Liberation Mono",
          "D2Coding",
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(25,31,40,.04), 0 6px 16px -10px rgba(25,31,40,.14)",
        sheet: "0 -12px 40px -20px rgba(25,31,40,.28)",
      },
      keyframes: {
        pop: {
          "0%": { transform: "scale(1)" },
          "45%": { transform: "scale(1.06)" },
          "100%": { transform: "scale(1)" },
        },
        rise: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        sheet: {
          from: { transform: "translateY(100%)" },
          to: { transform: "translateY(0)" },
        },
      },
      animation: {
        pop: "pop .32s cubic-bezier(.2,1.4,.4,1)",
        rise: "rise .22s ease",
        sheet: "sheet .28s cubic-bezier(.22,.9,.3,1)",
      },
    },
  },
  plugins: [],
};

export default config;

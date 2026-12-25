/** @type {import('tailwindcss').Config} */
module.exports = {
  // index.html 및 분리된 JS 모듈 전체에서 사용된 Tailwind 클래스를 스캔합니다.
  content: [
    "./index.html",
    "./js/**/*.js"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Noto Sans KR", "sans-serif"]
      },
      colors: {
        bora: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
          800: "#5b21b6",
          900: "#4c1d95"
        }
      }
    }
  },
  plugins: []
};
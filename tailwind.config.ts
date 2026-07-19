import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1f2933",
        line: "#d6dee6",
        mist: "#eef3f7",
        fern: "#1d7a57",
        coral: "#c95c43",
        sun: "#d69e2e"
      },
      boxShadow: {
        panel: "0 1px 2px rgba(31, 41, 51, 0.06)"
      }
    }
  },
  plugins: []
};

export default config;

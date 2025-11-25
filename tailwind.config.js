/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            colors: {
                dark: {
                    bg: "#0f0f0f",
                    surface: "#2a2a2a",
                    border: "#404040",
                    text: "#e0e0e0",
                    muted: "#888888",
                },
            },
        },
    },
    plugins: [],
};

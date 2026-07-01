/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#2563eb', // Blue 600
                    dark: '#1d4ed8',   // Blue 700
                    light: '#60a5fa',  // Blue 400
                },
                secondary: {
                    DEFAULT: '#64748b', // Slate 500
                    dark: '#475569',   // Slate 600
                    light: '#94a3b8',  // Slate 400
                },
                slate: {
                    50: '#f8fafc',
                    100: '#f1f5f9',
                    200: '#e2e8f0',
                    800: '#1e293b',
                    900: '#0f172a',
                },
                admin: {
                    cream: '#FEF3E2',
                    yellow: '#FAB12F',
                    orange: '#FA812F',
                    red: '#DD0303',
                },
                superadmin: {
                    light: '#91F9E5',
                    aqua: '#76F7BF',
                    emerald: '#5FDD9D',
                    green: '#499167',
                    charcoal: '#3F4531'
                }
            }
        },
    },
    plugins: [],
}

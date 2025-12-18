/**
 * Tailwind CSS Configuration
 * CDN kullanımı için global tailwind.config objesi
 * 
 * @see https://tailwindcss.com/docs/configuration
 * @version 1.0.0
 */

tailwind.config = {
    // Dark mode sınıf tabanlı
    darkMode: "class",

    theme: {
        extend: {
            // ==========================================
            // Custom Colors
            // ==========================================
            colors: {
                "primary": "#137fec",           // Ana mavi
                "background-light": "#f6f7f8", // Açık tema arka plan
                "background-dark": "#101922",  // Koyu tema arka plan
                "accent": "#c5a57a",           // Altın/Bej vurgu rengi
            },

            // ==========================================
            // Custom Fonts
            // ==========================================
            fontFamily: {
                "display": ["Space Grotesk", "sans-serif"],
                "handwritten": ["Caveat", "cursive"],
            },

            // ==========================================
            // Custom Border Radius
            // ==========================================
            borderRadius: {
                "DEFAULT": "0.5rem",
                "lg": "1rem",
                "xl": "1.5rem",
                "full": "9999px"
            },
        },
    },
};

console.log('⚙️ Tailwind config loaded');

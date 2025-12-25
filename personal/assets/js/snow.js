document.addEventListener('DOMContentLoaded', () => {
    // Global variable to simulate changing wind direction over time
    let globalWindMultiplier = 1; // Starts moving slightly right

    // Change wind direction/intensity every 3-7 seconds
    const changeWind = () => {
        // Random value between -1.5 (strong left) and 1.5 (strong right)
        globalWindMultiplier = (Math.random() - 0.5) * 3;
        setTimeout(changeWind, Math.random() * 4000 + 3000);
    };
    changeWind();

    const createSnowflake = () => {
        const snowflake = document.createElement('div');
        snowflake.classList.add('snowflake');

        // Random size between 2px and 5px
        const size = Math.random() * 3 + 2;
        snowflake.style.width = `${size}px`;
        snowflake.style.height = `${size}px`;

        // Random horizontal start position
        snowflake.style.left = `${Math.random() * 100}vw`;

        // Calculate end position based on global wind + local turbulence
        // Local turbulence: random value between -50px and 50px
        const localTurbulence = (Math.random() - 0.5) * 100;

        // Base drift based on global wind (e.g., 200px * 1.5 = 300px drift)
        const windOffset = (200 * globalWindMultiplier) + localTurbulence;

        snowflake.style.setProperty('--end-x', `${windOffset}px`);

        // Random fall duration between 3s and 8s
        const duration = Math.random() * 5 + 3;
        snowflake.style.animationDuration = `${duration}s`;

        // Randomize sway speed (fluttering effect)
        // Separate animation duration for sway (faster than fall)
        const swayDuration = Math.random() * 2 + 2; // 2-4s
        snowflake.style.animationDuration = `${duration}s, ${swayDuration}s`;

        // Random opacity
        snowflake.style.opacity = Math.random() * 0.5 + 0.3;

        document.body.appendChild(snowflake);

        // Remove after animation completes
        setTimeout(() => {
            snowflake.remove();
        }, duration * 1000);
    };

    // Create a new snowflake every 100ms
    setInterval(createSnowflake, 100);
});

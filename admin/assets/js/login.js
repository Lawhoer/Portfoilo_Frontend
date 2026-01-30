/**
 * Login Page Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const forgotLink = document.getElementById('forgotPasswordLink');
    let fadeOutTimeout; // Control fading timeline

    // --- Login Form Handling ---
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const emailInput = document.getElementById('email');
            const passwordInput = document.getElementById('password');
            const submitBtn = loginForm.querySelector('button[type="submit"]');

            if (!emailInput.value || !passwordInput.value) {
                AdminApp.showToast('Please fill in all fields.', 'error');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.innerHTML = `
                <span class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
                <span>Signing In...</span>
            `;

            setTimeout(() => {
                AdminApp.showToast('Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            }, 1000);
        });
    }

    // --- Forgot Password "BIG TEXT" Animation ---
    if (forgotLink) {
        forgotLink.addEventListener('click', (e) => {
            e.preventDefault();

            // Clear any pending fade-out to prevent conflict
            if (fadeOutTimeout) clearTimeout(fadeOutTimeout);

            // Select elements
            const letters = document.querySelectorAll('.sad-letter');
            const words = document.querySelectorAll('.foryou-word');
            const allElements = [...letters, ...words];

            // 1. Reset State (prepare for massive impact)
            // Restore fast impact classes and reset visual state
            allElements.forEach(el => {
                el.style.transitionDelay = ''; // Clear inline delay overrides

                // Switch back to fast animation classes
                el.classList.remove('duration-[2000ms]', 'ease-out');
                el.classList.add('duration-100', 'ease-in');

                // Hide and Scale Up
                el.classList.remove('opacity-100', 'scale-100');
                el.classList.add('opacity-0', 'scale-[5]');
            });

            // Force reflow
            void forgotLink.offsetWidth;

            // 2. Trigger "STAMP" Effect

            // SAD (Group Impact)
            setTimeout(() => {
                letters.forEach(el => {
                    el.classList.remove('opacity-0', 'scale-[5]');
                    el.classList.add('opacity-100', 'scale-100');
                });
            }, 50);

            // FOR-YOU (Sequential)
            setTimeout(() => {
                words.forEach(el => {
                    el.classList.remove('opacity-0', 'scale-[5]');
                    el.classList.add('opacity-100', 'scale-100');
                });
            }, 50);

            // 3. Schedule Slow Fade Out (2 seconds later)
            fadeOutTimeout = setTimeout(() => {
                allElements.forEach(el => {
                    // Switch to slow fade classes
                    el.classList.remove('duration-100', 'ease-in');
                    el.classList.add('duration-[2000ms]', 'ease-out');
                    el.style.transitionDelay = '0ms'; // Ensure all fade out together immediately

                    // Fade Out
                    el.classList.remove('opacity-100');
                    el.classList.add('opacity-0');
                });
            }, 2500); // 2.5s total wait (approx 2s after animation finishes)

        });
    }
});

/**
 * 3D Tilt Effect Module
 * Proje kartlarında mouse takipli 3D eğilme efekti
 * 
 * @author Portfolio Developer
 * @version 1.0.0
 */

const TiltEffect = (function () {
    'use strict';

    // ==========================================
    // Configuration
    // ==========================================
    const CONFIG = {
        perspective: 1000,
        scale: 1.02,
        maxRotation: 2,
        glareOpacity: 0.2,
        transitionDuration: {
            enter: 100,
            leave: 700
        },
        easing: {
            enter: 'ease-out',
            leave: 'cubic-bezier(0.03, 0.98, 0.52, 0.99)'
        }
    };

    // ==========================================
    // State
    // ==========================================
    let wrappers = [];

    // ==========================================
    // Private Methods
    // ==========================================

    /**
     * Transform değerini hesapla
     * @param {number} centerX - X merkez farkı
     * @param {number} centerY - Y merkez farkı
     * @param {number} distance - Merkezden uzaklık
     * @returns {string} - CSS transform değeri
     */
    function calculateTransform(centerX, centerY, distance) {
        return `
            perspective(${CONFIG.perspective}px)
            scale3d(${CONFIG.scale}, ${CONFIG.scale}, ${CONFIG.scale})
            rotate3d(
                ${centerY / 100},
                ${-centerX / 100},
                0,
                ${Math.log(distance) * CONFIG.maxRotation}deg
            )
        `;
    }

    /**
     * Mouse hareketine göre döndür
     * @param {MouseEvent} e - Mouse event
     * @param {HTMLElement} card - Kart elementi
     * @param {HTMLElement} wrapper - Wrapper elementi
     * @param {DOMRect} bounds - Wrapper sınırları
     */
    function rotateToMouse(e, card, wrapper, bounds) {
        const mouseX = e.clientX;
        const mouseY = e.clientY;
        const leftX = mouseX - bounds.x;
        const topY = mouseY - bounds.y;

        const center = {
            x: leftX - bounds.width / 2,
            y: topY - bounds.height / 2
        };

        const distance = Math.sqrt(center.x ** 2 + center.y ** 2);
        const transformValue = calculateTransform(center.x, center.y, distance);

        // Kart transform
        card.style.transform = transformValue;

        // Dekoratif çerçeveler
        const frames = wrapper.querySelectorAll('.decorative-frame');
        frames.forEach(frame => {
            frame.style.transform = transformValue;
        });

        // Glare efekti
        const glare = card.querySelector('.glare');
        if (glare) {
            glare.style.opacity = '1';
            glare.style.background = `radial-gradient(circle at ${leftX}px ${topY}px, rgba(255,255,255,${CONFIG.glareOpacity}) 0%, rgba(255,255,255,0) 100%)`;
        }

        // Gölge
        card.style.boxShadow = `
            ${-center.x / 10}px 
            ${center.y / 10 + 20}px 
            30px 
            rgba(0,0,0,0.2)
        `;
    }

    /**
     * Reset transform
     * @param {HTMLElement} card - Kart elementi
     * @param {HTMLElement} wrapper - Wrapper elementi
     */
    function resetTransform(card, wrapper) {
        const duration = CONFIG.transitionDuration.leave;
        const easing = CONFIG.easing.leave;

        card.style.transition = `transform ${duration}ms ${easing}, box-shadow ${duration}ms ease-out`;
        card.style.transform = 'perspective(1000px) scale3d(1, 1, 1) rotate3d(0, 0, 0, 0deg)';
        card.style.boxShadow = '';

        // Dekoratif çerçeveler
        const frames = wrapper.querySelectorAll('.decorative-frame');
        frames.forEach(frame => {
            frame.style.transition = `transform ${duration}ms ${easing}`;
            frame.style.transform = 'perspective(1000px) scale3d(1, 1, 1) rotate3d(0, 0, 0, 0deg)';
        });

        // Glare
        const glare = card.querySelector('.glare');
        if (glare) {
            glare.style.transition = `opacity ${duration}ms ease-out`;
            glare.style.opacity = '0';
        }
    }

    /**
     * Wrapper'a event listener'ları bağla
     * @param {HTMLElement} wrapper - Wrapper elementi
     */
    function setupWrapper(wrapper) {
        const card = wrapper.querySelector('.tilt-card');
        if (!card) return;

        let bounds;

        // Mouse enter
        wrapper.addEventListener('mouseenter', () => {
            bounds = wrapper.getBoundingClientRect();

            const duration = CONFIG.transitionDuration.enter;
            const easing = CONFIG.easing.enter;

            card.style.transition = `transform ${duration}ms ${easing}, box-shadow ${duration}ms ${easing}`;

            const frames = wrapper.querySelectorAll('.decorative-frame');
            frames.forEach(frame => {
                frame.style.transition = `transform ${duration}ms ${easing}`;
            });

            const glare = card.querySelector('.glare');
            if (glare) {
                glare.style.transition = 'opacity 0.3s ease-out';
            }
        });

        // Mouse move
        wrapper.addEventListener('mousemove', (e) => {
            rotateToMouse(e, card, wrapper, bounds);
        });

        // Mouse leave
        wrapper.addEventListener('mouseleave', () => {
            resetTransform(card, wrapper);
        });
    }

    // ==========================================
    // Public API
    // ==========================================
    return {
        /**
         * Modülü başlat
         */
        init: function () {
            wrappers = document.querySelectorAll('.project-wrapper');

            if (wrappers.length === 0) {
                console.warn('TiltEffect: No project wrappers found');
                return;
            }

            wrappers.forEach(setupWrapper);

            console.log('🎯 TiltEffect initialized');
        }
    };
})();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TiltEffect;
}

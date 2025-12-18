/**
 * Scribble Animation Module
 * Proje kartlarında el çizimi animasyonu
 * 
 * @author Portfolio Developer
 * @version 1.0.0
 */

const ScribbleAnimation = (function () {
    'use strict';

    // ==========================================
    // Configuration
    // ==========================================
    const CONFIG = {
        strokeColor: '#c5a57a',
        strokeWidth: 9,
        padding: 60,
        steps: 39,
        amplitude: 81,
        randomness: 0.75,
        drawDuration: 800,      // ms
        eraseDuration: 400,     // ms
        detectionDistance: 400  // px
    };

    // ==========================================
    // State
    // ==========================================
    let scribbleSVG = null;
    let path = null;
    let activeWrapper = null;
    let isAnimating = false;
    let wrappers = [];

    // ==========================================
    // Audio
    // ==========================================
    const scribbleAudio = new Audio('assets/sound/hand_drawn.mp3');
    scribbleAudio.volume = 0.5;
    let audioTimeout = null;
    let audioUnlocked = false;

    // ==========================================
    // Private Methods
    // ==========================================

    /**
     * SVG elementini oluştur
     */
    function createSVGElement() {
        scribbleSVG = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        scribbleSVG.setAttribute('fill', 'none');
        scribbleSVG.style.cssText = `
            position: absolute;
            pointer-events: none;
            z-index: 5;
            opacity: 0;
            transition: opacity 0.3s ease-out;
            filter: blur(1px);
            mix-blend-mode: normal;
            overflow: visible;
        `;

        path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute('stroke', CONFIG.strokeColor);
        path.setAttribute('stroke-width', CONFIG.strokeWidth);
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        path.style.opacity = '0.8';

        scribbleSVG.appendChild(path);
        document.body.appendChild(scribbleSVG);
    }

    /**
     * Ses çal
     */
    function playSound() {
        if (!audioUnlocked) return;

        clearTimeout(audioTimeout);
        scribbleAudio.pause();
        scribbleAudio.currentTime = 0;

        scribbleAudio.play().catch(() => { });

        audioTimeout = setTimeout(() => {
            scribbleAudio.pause();
            scribbleAudio.currentTime = 0;
        }, 600);
    }

    /**
     * Sesi aktifleştir (autoplay policy bypass)
     */
    function unlockAudio() {
        if (audioUnlocked) return;

        scribbleAudio.play()
            .then(() => {
                scribbleAudio.pause();
                scribbleAudio.currentTime = 0;
                audioUnlocked = true;

                // Event listener'ları temizle
                document.removeEventListener('click', unlockAudio);
                document.removeEventListener('scroll', unlockAudio);
                document.removeEventListener('wheel', unlockAudio);
                document.removeEventListener('touchstart', unlockAudio);
            })
            .catch(() => { });
    }

    /**
     * Zigzag path oluştur
     * @param {number} width - SVG genişliği
     * @param {number} height - SVG yüksekliği
     * @returns {string} - SVG path data
     */
    function generateZigzagPath(width, height) {
        let d = 'M 0 0';

        for (let i = 1; i <= CONFIG.steps; i++) {
            const t = i / CONFIG.steps;
            const bx = t * width;
            const by = t * height;
            const len = Math.sqrt(width * width + height * height);
            const ux = width / len;
            const uy = height / len;
            const px = -uy;
            const py = ux;
            const dir = (i % 2 === 0) ? 1 : -1;
            const noise = Math.sin(i * 123.456);
            const factor = Math.max(0.1, 1 + (noise * CONFIG.randomness));
            const currentAmp = (i === CONFIG.steps) ? 0 : CONFIG.amplitude * factor;
            const pointX = bx + (px * currentAmp * dir);
            const pointY = by + (py * currentAmp * dir);

            d += ` L ${pointX} ${pointY}`;
        }

        return d;
    }

    /**
     * Yeni scribble çiz
     * @param {HTMLElement} wrapper - Proje wrapper elementi
     */
    function drawNewScribble(wrapper) {
        const bounds = wrapper.getBoundingClientRect();
        const padding = CONFIG.padding;
        const width = bounds.width + (padding * 2);
        const height = bounds.height + (padding * 2);

        // SVG pozisyonlama
        scribbleSVG.style.width = `${width}px`;
        scribbleSVG.style.height = `${height}px`;
        scribbleSVG.style.left = `${bounds.left + window.scrollX - padding}px`;
        scribbleSVG.style.top = `${bounds.top + window.scrollY - padding}px`;
        scribbleSVG.setAttribute('viewBox', `0 0 ${width} ${height}`);

        // Path oluştur
        const pathData = generateZigzagPath(width, height);
        path.setAttribute('d', pathData);

        const newLength = path.getTotalLength();

        // Animasyon hazırlığı
        path.style.transition = 'none';
        path.style.strokeDasharray = newLength;
        path.style.strokeDashoffset = newLength;

        scribbleSVG.style.opacity = '1';

        // Force reflow
        path.getBoundingClientRect();

        // Çizim animasyonu
        setTimeout(() => {
            path.style.transition = `stroke-dashoffset ${CONFIG.drawDuration}ms ease-out`;
            path.style.strokeDashoffset = '0';
        }, 50);

        playSound();
    }

    /**
     * Scribble güncelle
     * @param {HTMLElement} wrapper - Hedef wrapper
     */
    function updateScribble(wrapper) {
        if (!wrapper || wrapper === activeWrapper || isAnimating) return;

        if (activeWrapper) {
            isAnimating = true;

            // Silme animasyonu
            path.style.transition = `stroke-dashoffset ${CONFIG.eraseDuration}ms ease-in`;
            path.style.strokeDashoffset = path.getTotalLength();
            scribbleSVG.style.opacity = '0';

            setTimeout(() => {
                activeWrapper = wrapper;
                drawNewScribble(wrapper);
                isAnimating = false;
            }, CONFIG.eraseDuration);
        } else {
            activeWrapper = wrapper;
            drawNewScribble(wrapper);
        }
    }

    /**
     * Aktif projeyi kontrol et
     */
    function checkActiveProject() {
        const viewportCenter = window.innerHeight / 2;
        let closestWrapper = null;
        let minDistance = Infinity;

        wrappers.forEach(wrapper => {
            const rect = wrapper.getBoundingClientRect();
            const wrapperCenter = rect.top + (rect.height / 2);
            const distance = Math.abs(viewportCenter - wrapperCenter);

            if (distance < minDistance && distance < CONFIG.detectionDistance) {
                minDistance = distance;
                closestWrapper = wrapper;
            }
        });

        if (closestWrapper) {
            updateScribble(closestWrapper);
        }
    }

    /**
     * Event listener'ları bağla
     */
    function bindEvents() {
        // Ses aktifleştirme
        document.addEventListener('scroll', unlockAudio, { once: true });
        document.addEventListener('wheel', unlockAudio, { once: true });
        document.addEventListener('click', unlockAudio, { once: true });
        document.addEventListener('touchstart', unlockAudio, { once: true });

        // Scroll ve resize
        window.addEventListener('scroll', () => {
            requestAnimationFrame(checkActiveProject);
        });

        window.addEventListener('resize', () => {
            requestAnimationFrame(checkActiveProject);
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
                console.warn('ScribbleAnimation: No project wrappers found');
                return;
            }

            createSVGElement();
            bindEvents();

            // İlk kontrol
            checkActiveProject();

            console.log('✏️ ScribbleAnimation initialized');
        },

        /**
         * Manuel güncelleme
         */
        update: checkActiveProject
    };
})();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScribbleAnimation;
}

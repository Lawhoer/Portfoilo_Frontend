/**
 * Image Slider Module
 * Proje görsellerinde sinematik cross-fade ve blur efektli slider
 * 
 * @author Portfolio Developer
 * @version 1.0.0
 */

const ImageSlider = (function () {
    'use strict';

    // ==========================================
    // Configuration
    // ==========================================
    const CONFIG = {
        transitionDuration: {
            image: 1200,
            blur: 600
        },
        texture: {
            fadeInDuration: 200,
            fadeOutDuration: 800,
            activeOpacity: 0.05,
            normalOpacity: 0.2
        },
        initialScale: 1.15,
        finalScale: 1,
        dotClasses: {
            active: 'h-1.5 w-8 rounded-full bg-accent shadow-[0_0_12px_rgba(197,165,122,0.7)] transition-all duration-500',
            inactive: 'h-1.5 w-1.5 rounded-full bg-slate-400/40 hover:bg-slate-400/60 cursor-pointer transition-all duration-500'
        }
    };

    // ==========================================
    // Private Methods
    // ==========================================

    /**
     * Slider instance oluştur
     * @param {HTMLElement} sliderGroup - Slider container elementi
     */
    function createSliderInstance(sliderGroup) {
        const track = sliderGroup.querySelector('.slider-track');
        const texture = sliderGroup.querySelector('.slider-texture');
        const images = track.querySelectorAll('img');
        const prevBtn = sliderGroup.querySelector('.slider-prev');
        const nextBtn = sliderGroup.querySelector('.slider-next');
        const dots = sliderGroup.querySelectorAll('.slider-dots > div');

        let currentIndex = 0;
        let isAnimating = false;
        const slideCount = images.length;

        /**
         * Çerçevenin arka planını görünen görselin kenar rengine eşitler.
         * Böylece geçişteki blur, kenarlarda koyu bir hale oluşturmaz.
         */
        function syncFrameColor() {
            const frame = track.parentElement;
            const color = images[currentIndex] && images[currentIndex].style.backgroundColor;
            if (frame && color) frame.style.backgroundColor = color;
        }

        /**
         * İlk kurulum
         */
        function setupInitialState() {
            const frame = track.parentElement;
            if (frame) frame.style.transition = 'background-color 0.6s ease';
            syncFrameColor();
            // Kenar rengi görsel yüklenince hesaplanır, o an görünen görselse çerçeveye de uygula
            images.forEach((img, index) => {
                img.addEventListener('edgecolor', () => {
                    if (index === currentIndex) syncFrameColor();
                });
            });

            if (texture) {
                texture.style.transition = 'opacity 0.6s ease, filter 0.6s ease';
            }

            images.forEach((img, index) => {
                img.style.transition = `opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1), transform 1.4s cubic-bezier(0.4, 0, 0.2, 1)`;

                if (index === 0) {
                    img.style.opacity = '1';
                    img.style.zIndex = '2';
                    img.style.transform = `scale(${CONFIG.finalScale})`;
                } else {
                    img.style.opacity = '0';
                    img.style.zIndex = '1';
                    img.style.transform = `scale(${CONFIG.initialScale})`;
                }
            });
        }

        /**
         * Slider'ı güncelle
         */
        function updateSlider() {
            if (isAnimating) return;
            isAnimating = true;

            syncFrameColor();

            // 1. Blur efekti başlat
            track.classList.remove('blur-out');
            track.classList.add('blur-in');

            if (texture) {
                texture.style.transition = `opacity ${CONFIG.texture.fadeInDuration}ms ease, filter 0.6s ease`;
                texture.classList.remove('blur-out');
                texture.classList.add('blur-in');
                texture.style.opacity = CONFIG.texture.activeOpacity.toString();
            }

            // 2. Görsel geçişi
            images.forEach((img, index) => {
                if (index === currentIndex) {
                    img.style.zIndex = '2';
                    img.style.opacity = '1';
                    img.style.transform = `scale(${CONFIG.finalScale})`;
                } else {
                    img.style.zIndex = '1';
                    img.style.opacity = '0';
                    img.style.transform = `scale(${CONFIG.initialScale})`;
                }
            });

            // 3. Blur'u kaldır
            setTimeout(() => {
                track.classList.remove('blur-in');
                track.classList.add('blur-out');

                if (texture) {
                    texture.style.transition = `opacity ${CONFIG.texture.fadeOutDuration}ms ease, filter 0.6s ease`;
                    texture.classList.remove('blur-in');
                    texture.classList.add('blur-out');
                    texture.style.opacity = CONFIG.texture.normalOpacity.toString();
                }
            }, CONFIG.transitionDuration.blur);

            // 4. Animasyonu kilitle
            setTimeout(() => {
                track.classList.remove('blur-out');
                if (texture) texture.classList.remove('blur-out');
                isAnimating = false;
            }, CONFIG.transitionDuration.image);

            // Dot'ları güncelle
            updateDots();
        }

        /**
         * Dot'ları güncelle
         */
        function updateDots() {
            dots.forEach((dot, index) => {
                dot.className = (index === currentIndex)
                    ? CONFIG.dotClasses.active
                    : CONFIG.dotClasses.inactive;
            });
        }

        /**
         * Sonraki slide
         */
        function nextSlide() {
            if (isAnimating || slideCount < 2) return;
            currentIndex = (currentIndex + 1) % slideCount;
            updateSlider();
        }

        /**
         * Önceki slide
         */
        function prevSlide() {
            if (isAnimating || slideCount < 2) return;
            currentIndex = (currentIndex - 1 + slideCount) % slideCount;
            updateSlider();
        }

        /**
         * Belirli slide'a git
         * @param {number} index - Hedef index
         */
        function goToSlide(index) {
            if (isAnimating || currentIndex === index) return;
            currentIndex = index;
            updateSlider();
        }

        /**
         * Event listener'ları bağla
         */
        function bindEvents() {
            if (nextBtn) {
                nextBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    nextSlide();
                });
            }

            if (prevBtn) {
                prevBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    prevSlide();
                });
            }

            dots.forEach((dot, index) => {
                dot.addEventListener('click', (e) => {
                    e.stopPropagation();
                    goToSlide(index);
                });
            });
        }

        // Başlat
        setupInitialState();
        bindEvents();

        // Public interface döndür
        return {
            next: nextSlide,
            prev: prevSlide,
            goTo: goToSlide,
            getCurrentIndex: () => currentIndex
        };
    }

    // ==========================================
    // Public API
    // ==========================================
    const instances = [];

    return {
        /**
         * Modülü başlat
         */
        init: function () {
            const sliders = document.querySelectorAll('.group\\/slider');

            if (sliders.length === 0) {
                console.warn('ImageSlider: No slider groups found');
                return;
            }

            sliders.forEach(sliderGroup => {
                const instance = createSliderInstance(sliderGroup);
                instances.push(instance);
            });

            console.log(`🖼️ ImageSlider initialized (${instances.length} sliders)`);
        },

        /**
         * Tüm slider instance'larını al
         */
        getInstances: function () {
            return instances;
        }
    };
})();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ImageSlider;
}

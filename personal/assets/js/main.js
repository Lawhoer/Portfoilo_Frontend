/**
 * Portfolio - Main JavaScript
 * Temel sayfa fonksiyonları
 * 
 * @author Portfolio Developer
 * @version 2.0.0
 */

(function () {
    'use strict';

    // ==========================================
    // SCROLL PROGRESS BAR
    // ==========================================
    const ScrollProgress = {
        element: null,

        init: function () {
            this.element = document.createElement('div');
            // styles.css: fixed top-0 left-0 h-3px bg-gradient... z-9999
            this.element.className = 'fixed top-0 left-0 h-[3px] z-[9999] bg-gradient-to-r from-[#137fec] to-[#c5a57a] transition-all duration-100 ease-linear';
            document.body.appendChild(this.element);
        },

        update: function () {
            if (!this.element) return;
            const scrollTop = window.scrollY;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const scrollPercent = (scrollTop / docHeight) * 100;
            this.element.style.width = `${scrollPercent}%`;
        }
    };

    // ==========================================
    // BACK TO TOP BUTTON
    // ==========================================
    const BackToTop = {
        element: null,
        threshold: 500,

        init: function () {
            this.element = document.getElementById('back-to-top');
            if (!this.element) return;

            this.element.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        },

        update: function () {
            if (!this.element) return;

            // Visibility Show/Hide
            if (window.scrollY > this.threshold) {
                this.element.classList.remove('opacity-0', 'invisible', 'translate-y-5');
                this.element.classList.add('opacity-100', 'visible');
            } else {
                this.element.classList.add('opacity-0', 'invisible', 'translate-y-5');
                this.element.classList.remove('opacity-100', 'visible');
            }

            // Prevent overlapping with footer / social icons
            const footer = document.querySelector('footer');
            if (footer) {
                const footerRect = footer.getBoundingClientRect();
                const windowHeight = window.innerHeight;
                
                // If the footer is visible on the screen
                if (footerRect.top < windowHeight) {
                    // Push the button up dynamically
                    const visibleFooterHeight = windowHeight - footerRect.top;
                    this.element.style.bottom = `${visibleFooterHeight + 32}px`; // 32px forms the base bottom padding
                } else {
                    // Reset to original position
                    this.element.style.bottom = '32px';
                }
            }
        }
    };

    // ==========================================
    // NAVIGATION
    // ==========================================
    const Navigation = {
        navbar: null,
        lastScroll: 0,

        init: function () {
            this.navbar = document.getElementById('navbar');
        },

        update: function () {
            if (!this.navbar) return;
            const currentScroll = window.scrollY;

            // Scroll efekti
            // styles.css: background: rgba(12, 20, 25, 0.4) !important; backdrop-filter: blur(20px);
            const scrollClasses = ['bg-[#0c1419]/40', 'backdrop-blur-[20px]'];

            if (currentScroll > 50) {
                this.navbar.classList.add(...scrollClasses);
            } else {
                this.navbar.classList.remove(...scrollClasses);
            }

            // Gizle/Göster
            if (currentScroll > this.lastScroll && currentScroll > 500) {
                this.navbar.style.transform = 'translateY(-100%)';
            } else {
                this.navbar.style.transform = 'translateY(0)';
            }

            this.lastScroll = currentScroll;
        }
    };

    // ==========================================
    // REVEAL ON SCROLL
    // ==========================================
    const RevealOnScroll = {
        elements: [],
        observer: null,

        init: function () {
            this.elements = document.querySelectorAll('.reveal, .reveal-rotate, .reveal-left');

            this.observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                    }
                });
            }, {
                threshold: 0.1,
                rootMargin: '0px 0px -50px 0px'
            });

            this.elements.forEach(el => this.observer.observe(el));
        }
    };
    window.RevealOnScroll = RevealOnScroll;

    // ==========================================
    // SMOOTH SCROLL
    // ==========================================
    const SmoothScroll = {
        init: function () {
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', function (e) {
                    e.preventDefault();
                    const targetId = this.getAttribute('href');
                    if (targetId === '#') return;

                    const target = document.querySelector(targetId);
                    if (target) {
                        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            });
        }
    };

    // ==========================================
    // YEAR IN FOOTER
    // ==========================================
    const FooterYear = {
        init: function () {
            const yearSpan = document.getElementById('current-year');
            if (yearSpan) {
                yearSpan.textContent = new Date().getFullYear();
            }
        }
    };

    // ==========================================
    // INITIALIZATION
    // ==========================================
    document.addEventListener('DOMContentLoaded', () => {
        // Modülleri başlat
        ScrollProgress.init();
        BackToTop.init();
        Navigation.init();
        SmoothScroll.init();
        FooterYear.init();

        // Scroll event listener
        window.addEventListener('scroll', () => {
            requestAnimationFrame(() => {
                ScrollProgress.update();
                BackToTop.update();
                Navigation.update();
            });
        });

        // İlk güncellemeler
        ScrollProgress.update();
        BackToTop.update();

        console.log('📄 Main.js loaded');
    });

})();

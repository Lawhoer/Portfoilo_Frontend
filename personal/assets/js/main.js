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

            // Tailwind classes for visibility animation
            // Default (Hide): opacity-0 invisible translate-y-5
            // Show: opacity-100 visible translate-y-0

            if (window.scrollY > this.threshold) {
                this.element.classList.remove('opacity-0', 'invisible', 'translate-y-5');
                this.element.classList.add('opacity-100', 'visible', 'translate-y-0');
            } else {
                this.element.classList.add('opacity-0', 'invisible', 'translate-y-5');
                this.element.classList.remove('opacity-100', 'visible', 'translate-y-0');
            }
        }
    };

    // ==========================================
    // NAVIGATION
    // ==========================================
    const Navigation = {
        navbar: null,
        mobileMenu: null,
        mobileMenuBtn: null,
        mobileMenuClose: null,
        mobileMenuOverlay: null,
        lastScroll: 0,

        init: function () {
            this.navbar = document.getElementById('navbar');
            this.mobileMenu = document.getElementById('mobile-menu');
            this.mobileMenuBtn = document.getElementById('mobile-menu-btn');
            this.mobileMenuClose = document.getElementById('mobile-menu-close');
            this.mobileMenuOverlay = document.getElementById('mobile-menu-overlay');

            this.bindEvents();
        },

        bindEvents: function () {
            if (this.mobileMenuBtn && this.mobileMenu) {
                this.mobileMenuBtn.addEventListener('click', () => this.openMenu());
                this.mobileMenuClose?.addEventListener('click', () => this.closeMenu());
                this.mobileMenuOverlay?.addEventListener('click', () => this.closeMenu());
            }
        },

        openMenu: function () {
            this.mobileMenu?.classList.add('open');
            this.mobileMenuOverlay?.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        },

        closeMenu: function () {
            this.mobileMenu?.classList.remove('open');
            this.mobileMenuOverlay?.classList.add('hidden');
            document.body.style.overflow = '';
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
        RevealOnScroll.init();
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

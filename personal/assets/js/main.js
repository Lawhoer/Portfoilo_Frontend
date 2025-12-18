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
            this.element.className = 'scroll-progress';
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
            this.element = document.createElement('button');
            this.element.className = 'back-to-top';
            this.element.innerHTML = '<span class="material-symbols-outlined">keyboard_arrow_up</span>';
            this.element.setAttribute('aria-label', 'Yukarı çık');
            document.body.appendChild(this.element);

            this.element.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        },

        update: function () {
            if (!this.element) return;
            if (window.scrollY > this.threshold) {
                this.element.classList.add('visible');
            } else {
                this.element.classList.remove('visible');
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
            if (currentScroll > 50) {
                this.navbar.classList.add('scrolled');
            } else {
                this.navbar.classList.remove('scrolled');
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

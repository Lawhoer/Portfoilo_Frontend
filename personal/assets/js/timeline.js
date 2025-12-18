/**
 * Timeline Progress Module
 * Kariyer zaman çizelgesi ilerleme animasyonu
 * 
 * @author Portfolio Developer
 * @version 1.0.0
 */

const TimelineProgress = (function () {
    'use strict';

    // ==========================================
    // State
    // ==========================================
    let progressEl = null;
    let baseLineEl = null;
    let items = [];

    // ==========================================
    // Selectors
    // ==========================================
    const SELECTORS = {
        progress: '#timeline-progress',
        baseLine: '.absolute.left-0.md\\:left-1\\/2.top-\\[2rem\\].bottom-\\[2rem\\]',
        items: '.timeline-item',
        dot: '.absolute.z-10',
        icon: '.material-symbols-outlined'
    };

    // ==========================================
    // CSS Classes
    // ==========================================
    const CLASSES = {
        active: {
            dot: ['border-accent', 'bg-accent', 'scale-110'],
            icon: ['text-white']
        },
        inactive: {
            dot: ['border-slate-700', 'bg-background-dark'],
            icon: ['text-slate-400', 'group-hover:text-accent']
        }
    };

    // ==========================================
    // Private Methods
    // ==========================================

    /**
     * DOM elementlerini yakala
     */
    function cacheElements() {
        progressEl = document.querySelector(SELECTORS.progress);
        baseLineEl = document.querySelector(SELECTORS.baseLine);
        items = document.querySelectorAll(SELECTORS.items);
    }

    /**
     * Base line'ı konumlandır
     * @param {DOMRect} containerRect - Container rect
     * @param {number} containerTop - Container üst pozisyonu
     */
    function positionBaseLine(containerRect, containerTop) {
        if (!baseLineEl || items.length < 2) return;

        const firstItem = items[0];
        const lastItem = items[items.length - 1];

        const firstRect = firstItem.getBoundingClientRect();
        const firstCenterRel = (firstRect.top + window.scrollY - containerTop) + (firstRect.height / 2);

        const lastRect = lastItem.getBoundingClientRect();
        const lastCenterRel = (lastRect.top + window.scrollY - containerTop) + (lastRect.height / 2);

        baseLineEl.style.top = `${firstCenterRel}px`;
        baseLineEl.style.height = `${lastCenterRel - firstCenterRel}px`;
        baseLineEl.style.bottom = 'auto';
    }

    /**
     * Progress bar'ı güncelle
     * @param {number} activeIndex - Aktif item index'i
     * @param {number} containerTop - Container üst pozisyonu
     */
    function updateProgressBar(activeIndex, containerTop) {
        if (!progressEl || items.length === 0) return;

        const firstItem = items[0];
        const firstRect = firstItem.getBoundingClientRect();
        const firstCenterRel = (firstRect.top + window.scrollY - containerTop) + (firstRect.height / 2);

        if (activeIndex >= 0) {
            const activeItem = items[activeIndex];
            const activeRect = activeItem.getBoundingClientRect();
            const activeCenterRel = (activeRect.top + window.scrollY - containerTop) + (activeRect.height / 2);
            const progressHeight = Math.max(0, activeCenterRel - firstCenterRel);

            progressEl.style.top = `${firstCenterRel}px`;
            progressEl.style.height = `${progressHeight}px`;
        } else {
            progressEl.style.height = '0px';
        }
    }

    /**
     * Dot durumlarını güncelle
     * @param {number} activeIndex - Aktif item index'i
     */
    function updateDots(activeIndex) {
        items.forEach((item, index) => {
            const dot = item.querySelector(SELECTORS.dot);
            const icon = item.querySelector(SELECTORS.icon);

            if (index <= activeIndex) {
                // Aktif
                if (dot) {
                    dot.classList.remove(...CLASSES.inactive.dot);
                    dot.classList.add(...CLASSES.active.dot);
                }
                if (icon) {
                    icon.classList.remove(...CLASSES.inactive.icon);
                    icon.classList.add(...CLASSES.active.icon);
                }
            } else {
                // Pasif
                if (dot) {
                    dot.classList.add(...CLASSES.inactive.dot);
                    dot.classList.remove(...CLASSES.active.dot);
                }
                if (icon) {
                    icon.classList.add(...CLASSES.inactive.icon);
                    icon.classList.remove(...CLASSES.active.icon);
                }
            }
        });
    }

    /**
     * Timeline'ı güncelle
     */
    function update() {
        if (!progressEl || items.length === 0) return;

        const viewportCenter = window.scrollY + (window.innerHeight * 0.6);
        let activeIndex = -1;

        // Aktif item'ı bul
        items.forEach((item, index) => {
            const rect = item.getBoundingClientRect();
            const itemCenter = rect.top + window.scrollY + (rect.height / 2);

            if (viewportCenter >= itemCenter) {
                activeIndex = index;
            }
        });

        // Container bilgisi
        const containerRect = items[0].parentElement.getBoundingClientRect();
        const containerTop = containerRect.top + window.scrollY;

        // Güncellemeler
        positionBaseLine(containerRect, containerTop);
        updateProgressBar(activeIndex, containerTop);
        updateDots(activeIndex);
    }

    /**
     * Event listener'ları bağla
     */
    function bindEvents() {
        window.addEventListener('scroll', () => {
            requestAnimationFrame(update);
        });

        window.addEventListener('resize', () => {
            requestAnimationFrame(update);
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
            cacheElements();

            if (items.length === 0) {
                console.warn('TimelineProgress: No timeline items found');
                return;
            }

            bindEvents();
            update();

            console.log('📊 TimelineProgress initialized');
        },

        /**
         * Manuel güncelleme
         */
        update: update
    };
})();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TimelineProgress;
}

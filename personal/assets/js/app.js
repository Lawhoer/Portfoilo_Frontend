/**
 * App.js - Application Initializer
 * Orchestrates API Fetching, UI Rendering, and Module Initialization
 * 
 * @author Portfolio Developer
 * @version 2.0.0
 */

(function () {
    'use strict';

    function initModule(name, module) {
        if (typeof module !== 'undefined' && typeof module.init === 'function') {
            try {
                module.init();
                console.log(`✅ ${name} initialized.`);
            } catch (error) {
                console.error(`❌ ${name} initialization failed:`, error);
            }
        }
    }

    // Profile ID default (can be updated dynamically)
    const DEFAULT_PROFILE_ID = 67;

    async function loadDataAndRenderUI() {
        console.log('Fetching application data from backend...');

        try {
            // Fetch everything in parallel
            const [profile, stats, careers, projects, socials] = await Promise.all([
                ApiService.getProfile(DEFAULT_PROFILE_ID),
                ApiService.getStats(DEFAULT_PROFILE_ID),
                ApiService.getCareers(DEFAULT_PROFILE_ID),
                ApiService.getProjects(DEFAULT_PROFILE_ID),
                ApiService.getSocials(DEFAULT_PROFILE_ID)
            ]);

            // If the backend is off or returns null for the main profile, treat it as a critical failure.
            if (!profile) {
                throw new Error("Critical data (Profile) failed to load. Backend might be offline.");
            }

            console.log('Data fetched successfully!');

            // Render UI Components synchronously
            if (profile) {
                window.UiRenderer.renderProfile(profile);
                window.UiRenderer.renderContactInfo(profile);
            }
            if (stats) window.UiRenderer.renderStats(stats);
            if (careers) window.UiRenderer.renderCareers(careers);
            if (projects) window.UiRenderer.renderProjects(projects);
            if (socials) window.UiRenderer.renderSocials(socials);

            // Initialize forms
            window.UiRenderer.initContactForm(DEFAULT_PROFILE_ID);

            return true;
        } catch (err) {
            console.error('Failed to load and render data:', err);
            return false;
        }
    }

    /**
     * DOMContentLoaded
     */
    document.addEventListener('DOMContentLoaded', async () => {
        console.log('Bootstrapping Application...');

        let isSuccess = true;
        // 1. Fetch & Render Dynamic Data FIRST
        if (typeof ApiService !== 'undefined' && typeof UiRenderer !== 'undefined') {
            isSuccess = await loadDataAndRenderUI();
        } else {
            console.warn('ApiService or UiRenderer is missing. Running static mode.');
        }

        const loader = document.getElementById('global-loader');

        // IF DATA FETCH FAILED
        if (!isSuccess) {
            if (loader) {
                const textEl = loader.querySelector('p');
                if (textEl) {
                    textEl.textContent = 'Server connection failed. Please refresh.';
                    textEl.classList.remove('text-accent', 'animate-pulse');
                    textEl.classList.add('text-red-500');
                }
                const spinner = loader.querySelector('.border-accent');
                if (spinner) {
                    spinner.classList.remove('border-accent', 'animate-spin');
                    spinner.classList.add('border-red-500');
                }
            }
            // Stop executing UI logic since data isn't there
            return;
        }

        // 2. Core Modules (sürekli animasyonları vs başlatma)
        // Bu modüller DOM üzerindeki render işlemleri tamamlandıktan sonra başlatılmalıdır ki 
        // HTML elementlerine düzgünce hook olabilsinler.
        console.log('Initializing UI Modules...');

        // Modules that don't depend on initial visual reveal
        initModule('TimelineProgress', typeof TimelineProgress !== 'undefined' ? TimelineProgress : undefined);
        initModule('TiltEffect', typeof TiltEffect !== 'undefined' ? TiltEffect : undefined);
        initModule('ImageSlider', typeof ImageSlider !== 'undefined' ? ImageSlider : undefined);

        // Analytics Tracker – tüm DOM hazır olduktan sonra başlat
        if (typeof Tracker !== 'undefined') {
            Tracker.init();
        }

        console.log('App data ready, waiting for loader...');

        // Remove Loader
        if (loader) {
            // Small delay to ensure rendering and animations stabilize
            setTimeout(() => {
                loader.classList.add('opacity-0');

                // Trigger entry animations EXACTLY when loader starts fading out
                initModule('ScribbleAnimation', typeof ScribbleAnimation !== 'undefined' ? ScribbleAnimation : undefined);
                if (typeof RevealOnScroll !== 'undefined' && typeof RevealOnScroll.init === 'function') {
                    try {
                        if (RevealOnScroll.observer) RevealOnScroll.observer.disconnect();
                        RevealOnScroll.init();
                    } catch (e) { }
                }

                setTimeout(() => loader.remove(), 500);
            }, 300);
        } else {
            // Fallback if no loader
            initModule('ScribbleAnimation', typeof ScribbleAnimation !== 'undefined' ? ScribbleAnimation : undefined);
            if (typeof RevealOnScroll !== 'undefined' && typeof RevealOnScroll.init === 'function') {
                RevealOnScroll.init();
            }
        }
    });

})();

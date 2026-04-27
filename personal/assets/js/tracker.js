/**
 * tracker.js - Portfolio Analytics Tracker
 * Kullanıcı davranışlarını izler ve backend PageEvents API'sine raporlar.
 *
 * EventType Enum (backend):
 *   PageView      = 0  → Sayfa ilk açıldığında (sadece bir kez)
 *   Click         = 1  → Navbar, sosyal medya, mailto, back-to-top
 *   FormSubmit    = 2  → Contact formu gönderildiğinde
 *   PageInViewed  = 3  → Sayfadaki bölümler görüntülendiğinde
 *   ProjectClick  = 4  → Proje alanındaki tüm tıklamalar (slider, link vs.)
 *   PageClosed    = 5  → Sayfa kapanınca (toplam süre dahil)
 *   Custom        = 6  → Müzik player etkileşimleri
 *
 * Entity alanları (PageEventCreateDTO):
 *   eventType, pagePath, elementId, elementTag, sessionId, projectId, socialId, extraData
 */

const Tracker = (() => {
    'use strict';

    // ─── Config ──────────────────────────────────────────────────────────────
    const API_TRACK = 'http://localhost:46473/api/PageEvents/track';
    const API_BATCH = 'http://localhost:46473/api/PageEvents/track/batch';
    const PAGE_PATH = window.location.pathname || '/';

    const EventType = {
        PageView:     0,
        Click:        1,
        FormSubmit:   2,
        PageInViewed: 3,
        ProjectClick: 4,
        PageClosed:   5,
        Custom:       6
    };

    // ─── Session ─────────────────────────────────────────────────────────────
    function getSessionId() {
        let sid = sessionStorage.getItem('_tracker_sid');
        if (!sid) {
            sid = 'sess_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
            sessionStorage.setItem('_tracker_sid', sid);
        }
        return sid;
    }
    const SESSION_ID  = getSessionId();
    const _pageOpenAt = Date.now();

    // ─── Batch Queue ─────────────────────────────────────────────────────────
    const _queue = [];
    let _timer = null;

    function _build(eventType, opts = {}) {
        return {
            eventType,
            pagePath:  opts.pagePath   ?? PAGE_PATH,
            elementId: opts.elementId  ?? null,
            elementTag:opts.elementTag ?? null,
            sessionId: SESSION_ID,
            projectId: opts.projectId  ?? null,   // ← FK — nullable int
            socialId:  opts.socialId   ?? null,   // ← FK — nullable int
            extraData: opts.extraData ? JSON.stringify(opts.extraData) : null
        };
    }

    function _enqueue(eventType, opts = {}) {
        _queue.push(_build(eventType, opts));
        if (_timer) clearTimeout(_timer);
        if (_queue.length >= 15) {
            _flush();
        } else {
            _timer = setTimeout(_flush, 2000);
        }
    }

    async function _flush() {
        if (_timer) { clearTimeout(_timer); _timer = null; }
        if (_queue.length === 0) return;
        const batch = _queue.splice(0, _queue.length);
        try {
            await fetch(API_BATCH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ events: batch }),
                keepalive: true
            });
        } catch (_) { /* silent */ }
    }

    // Sayfa kapanırken kuyruktakileri ilet
    window.addEventListener('pagehide', _flush);

    // ─── Yardımcı: .project-item'den id ve title al ──────────────────────────
    function _getProjectInfo(el) {
        const article = el.closest('.project-item');
        if (!article) return { projectId: null, projectTitle: 'unknown' };
        return {
            projectId:    parseInt(article.dataset.projectId) || null,
            projectTitle: article.dataset.projectTitle || article.querySelector('h3')?.textContent?.trim() || 'unknown'
        };
    }

    // =========================================================================
    // 0. PAGE VIEW — Sayfa ilk açıldığında tek seferlik
    // =========================================================================
    function _trackPageView() {
        _enqueue(EventType.PageView, {
            extraData: {
                referrer: document.referrer || 'direct',
                language: navigator.language,
                screenW:  screen.width,
                screenH:  screen.height
            }
        });
    }

    // =========================================================================
    // 1 + 4. CLICK / PROJECT CLICK
    //   • Proje alanı  → ProjectClick (4) + projectId  [capture:true]
    //   • Diğerleri    → Click (1)                     [bubble]
    //
    //   capture:true neden gerekli:
    //   slider.js'de e.stopPropagation() var → bubble kesilir → normal listener
    //   slider butonlarını yakalayamaz. Capture aşaması bubble'dan ÖNCE çalışır,
    //   stopPropagation henüz çağrılmamıştır, event durdurulmamıştır.
    // =========================================================================
    function _initClickTracking() {

        // ── A) Proje alanı — capture:true ─────────────────────────────────────
        document.addEventListener('click', (e) => {
            const projectItem = e.target.closest('.project-item');
            if (!projectItem) return;

            const { projectId, projectTitle } = _getProjectInfo(e.target);

            // Slider prev butonu
            if (e.target.closest('.slider-prev')) {
                _enqueue(EventType.ProjectClick, {
                    elementId:  e.target.closest('.slider-prev').id || null,
                    elementTag: 'BUTTON',
                    projectId,
                    extraData:  { action: 'project_slider_click', direction: 'prev', project: projectTitle }
                });
                return;
            }

            // Slider next butonu
            if (e.target.closest('.slider-next')) {
                _enqueue(EventType.ProjectClick, {
                    elementId:  e.target.closest('.slider-next').id || null,
                    elementTag: 'BUTTON',
                    projectId,
                    extraData:  { action: 'project_slider_click', direction: 'next', project: projectTitle }
                });
                return;
            }

            // Proje URL / GitHub butonu
            if (e.target.closest('[data-track-project]')) {
                const btn = e.target.closest('[data-track-project]');
                _enqueue(EventType.ProjectClick, {
                    elementId:  btn.id || null,
                    elementTag: 'A',
                    projectId,
                    extraData:  { action: 'project_url_click', project: projectTitle, href: btn.getAttribute('href') }
                });
                return;
            }

            // Proje alanına genel tıklama (görsel, frame vs.)
            _enqueue(EventType.ProjectClick, {
                elementTag: e.target.tagName,
                projectId,
                extraData:  { action: 'project_area_click', project: projectTitle }
            });

        }, { capture: true });

        // ── B) Diğer tıklamalar — normal bubble ───────────────────────────────
        document.addEventListener('click', (e) => {
            const target = e.target;

            // Navbar linkleri
            const navAnchor = target.closest('nav a[href^="#"]');
            if (navAnchor) {
                _enqueue(EventType.Click, {
                    elementId:  navAnchor.id || null,
                    elementTag: 'A',
                    extraData: {
                        action:  'navbar_link_click',
                        section: navAnchor.getAttribute('href'),
                        text:    navAnchor.innerText?.trim()
                    }
                });
                return;
            }

            // Sosyal medya linkleri
            const socialAnchor = target.closest('#social-icons-container a');
            if (socialAnchor) {
                const platform = socialAnchor.getAttribute('aria-label')
                              || socialAnchor.dataset.platform
                              || _urlToPlatform(socialAnchor.href)
                              || 'unknown';
                _enqueue(EventType.Click, {
                    elementId:  socialAnchor.id || null,
                    elementTag: 'A',
                    socialId:   parseInt(socialAnchor.dataset.socialId) || null,
                    extraData: { action: 'social_media_click', platform, href: socialAnchor.href }
                });
                return;
            }

            // Mailto linkleri
            const mailtoLink = target.closest('a[href^="mailto:"]');
            if (mailtoLink) {
                _enqueue(EventType.Click, {
                    elementId:  mailtoLink.id || null,
                    elementTag: 'A',
                    extraData:  { action: 'mailto_click', email: mailtoLink.href.replace('mailto:', '') }
                });
                return;
            }

            // Back to top
            const backToTop = target.closest('#back-to-top');
            if (backToTop) {
                _enqueue(EventType.Click, {
                    elementId:  'back-to-top',
                    elementTag: 'BUTTON',
                    extraData:  { action: 'back_to_top_click' }
                });
            }
        });
    }

    function _urlToPlatform(url) {
        if (!url) return null;
        const u = url.toLowerCase();
        if (u.includes('github'))    return 'GitHub';
        if (u.includes('linkedin'))  return 'LinkedIn';
        if (u.includes('twitter') || u.includes('x.com')) return 'Twitter/X';
        if (u.includes('instagram')) return 'Instagram';
        if (u.includes('youtube'))   return 'YouTube';
        return null;
    }

    // =========================================================================
    // 2. FORM SUBMIT — Contact formu
    // =========================================================================
    function _initFormTracking() {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', () => {
            _enqueue(EventType.FormSubmit, {
                elementId:  'contact-form',
                elementTag: 'FORM',
                extraData:  { action: 'contact_form_submitted' }
            });
        });
    }

    // =========================================================================
    // 3. PAGE IN VIEWED — Bölüm ilk görüntülendiğinde, her bölüm tek seferlik
    // =========================================================================
    function _initSectionTracking() {
        const sections = document.querySelectorAll('section[id]');
        if (!sections.length) return;

        const viewedOnce = new Set();

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const id = entry.target.id;
                if (viewedOnce.has(id)) return;
                viewedOnce.add(id);
                _enqueue(EventType.PageInViewed, {
                    elementId:  id,
                    elementTag: 'SECTION',
                    extraData:  { action: 'section_viewed', section: id }
                });
            });
        }, { threshold: 0.4 });

        sections.forEach(sec => observer.observe(sec));
    }

    // =========================================================================
    // 5. PAGE CLOSED — Sayfa kapanınca toplam süreyle birlikte
    // =========================================================================
    function _initPageCloseTracking() {
        window.addEventListener('pagehide', () => {
            const totalSeconds = Math.round((Date.now() - _pageOpenAt) / 1000);
            const payload = _build(EventType.PageClosed, {
                extraData: { action: 'site_closed', totalTimeSeconds: totalSeconds }
            });
            fetch(API_TRACK, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                keepalive: true
            }).catch(() => {});
        });
    }

    // =========================================================================
    // 6. CUSTOM — Müzik player etkileşimleri
    // =========================================================================
    function _trackMusic(action, songTitle) {
        _enqueue(EventType.Custom, {
            elementId:  action === 'song_changed' ? 'change-song-btn' : 'play-song-btn',
            elementTag: 'BUTTON',
            extraData:  { action, song: songTitle }
        });
    }

    // =========================================================================
    // PUBLIC API
    // =========================================================================

    function track(eventType, opts = {}) { _enqueue(eventType, opts); }
    function trackMusic(action, songTitle) { _trackMusic(action, songTitle); }

    function init() {
        _trackPageView();
        _initClickTracking();
        _initFormTracking();
        _initSectionTracking();
        _initPageCloseTracking();
        console.log('📊 Tracker v4 | Session:', SESSION_ID);
    }

    return { init, track, trackMusic, EventType };
})();

window.Tracker = Tracker;

/**
 * App.js - Application Initializer
 * Tüm modülleri DOMContentLoaded sonrası başlatır
 * 
 * @author Portfolio Developer
 * @version 2.0.0
 * 
 * Modül yükleme sırası (index.html):
 * 1. main.js          - Temel sayfa fonksiyonları (scroll, navigation, reveal)
 * 2. music-player.js  - Footer müzik oynatıcı (kendi init var)
 * 3. scribble-animation.js - Proje çerçeve animasyonu
 * 4. timeline.js      - Kariyer timeline progress
 * 5. tilt-effect.js   - Proje kartları 3D efekti
 * 6. slider.js        - Proje görsel slider'ları
 * 7. app.js           - Bu dosya (tüm modülleri başlatır)
 */

(function () {
    'use strict';

    /**
     * Modül başlatma fonksiyonu
     * @param {string} name - Modül adı
     * @param {Object} module - Modül objesi
     */
    function initModule(name, module) {
        if (typeof module !== 'undefined' && typeof module.init === 'function') {
            try {
                module.init();
            } catch (error) {
                console.error(`❌ ${name} initialization failed:`, error);
            }
        }
    }

    /**
     * Sayfa hazır olduğunda tüm modülleri başlat
     */
    document.addEventListener('DOMContentLoaded', () => {
        console.log('🔄 Initializing application modules...');

        // ==========================================
        // Core Modules (sıralı başlatma)
        // ==========================================

        // 1. Timeline Progress (kariyer zaman çizelgesi)
        initModule('TimelineProgress', typeof TimelineProgress !== 'undefined' ? TimelineProgress : undefined);

        // 2. Scribble Animation (proje çerçeve animasyonu)
        initModule('ScribbleAnimation', typeof ScribbleAnimation !== 'undefined' ? ScribbleAnimation : undefined);

        // 3. Tilt Effect (proje kartları 3D efekti)
        initModule('TiltEffect', typeof TiltEffect !== 'undefined' ? TiltEffect : undefined);

        // 4. Image Slider (proje görsel slider'ları)
        initModule('ImageSlider', typeof ImageSlider !== 'undefined' ? ImageSlider : undefined);

        // ==========================================
        // Başlatma tamamlandı
        // ==========================================
        console.log('✅ All modules initialized successfully');
        console.log('🚀 App ready');
    });

})();

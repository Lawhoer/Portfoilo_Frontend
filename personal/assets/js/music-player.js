/**
 * Music Player Module
 * Footer'daki müzik oynatıcısı kontrolü
 * 
 * @author Portfolio Developer
 * @version 1.0.0
 */

const MusicPlayer = (function () {
    'use strict';

    // ==========================================
    // Configuration
    // ==========================================
    const CONFIG = {
        songs: [
            {
                title: "Devils Never Cry",
                path: "assets/sound/devils_never_crys.mp3"
            },
            {
                title: "The Windmills Of Your Mind",
                path: "assets/sound/The_Windmills_Of_Your_Mind.mp3"
            }
        ],
        defaultVolume: 0.5,
        scrambleDuration: 700,
        scrambleChars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%^&*',
        scrambleSteps: 30,
        accentColor: '#c5a57a'
    };

    // ==========================================
    // State
    // ==========================================
    let currentSongIndex = 0;
    let audio = null;
    let isPlaying = false;
    let titleWrapper = null;

    // ==========================================
    // DOM Elements
    // ==========================================
    let elements = {
        playBtn: null,
        playIcon: null,
        changeBtn: null,
        playerControls: null,
        songTitle: null
    };

    // ==========================================
    // Private Methods
    // ==========================================

    /**
     * DOM elementlerini yakala
     */
    function cacheElements() {
        elements.playBtn = document.getElementById('play-song-btn');
        elements.playIcon = document.getElementById('play-icon');
        elements.changeBtn = document.getElementById('change-song-btn');
        elements.playerControls = document.getElementById('player-controls');
        elements.songTitle = document.getElementById('song-title');
    }

    /**
     * Title wrapper oluştur (smooth width animasyonu için)
     */
    function createTitleWrapper() {
        if (!elements.songTitle) return;

        titleWrapper = document.getElementById('title-wrapper');

        if (!titleWrapper) {
            titleWrapper = document.createElement('div');
            titleWrapper.id = 'title-wrapper';
            titleWrapper.className = 'overflow-hidden whitespace-nowrap transition-[width] duration-700 ease-in-out will-change-[width]';

            elements.songTitle.parentNode.insertBefore(titleWrapper, elements.songTitle);
            titleWrapper.appendChild(elements.songTitle);
            titleWrapper.style.width = 'auto';
        }
    }

    /**
     * Audio player'ı başlat
     */
    function initAudio() {
        audio = new Audio(CONFIG.songs[currentSongIndex].path);
        audio.volume = CONFIG.defaultVolume;

        audio.addEventListener('ended', handleTrackEnd);
    }

    /**
     * Şarkı bittiğinde
     */
    function handleTrackEnd() {
        isPlaying = false;
        updatePlayIcon();
    }

    /**
     * Play ikonunu güncelle
     */
    function updatePlayIcon() {
        if (!elements.playBtn || !elements.playIcon) return;

        if (isPlaying) {
            elements.playIcon.textContent = 'pause_circle';
            elements.playBtn.classList.add('text-accent');
            elements.playBtn.classList.remove('text-[#9db2b9]');
        } else {
            elements.playIcon.textContent = 'play_circle';
            elements.playBtn.classList.remove('text-accent');
            elements.playBtn.classList.add('text-[#9db2b9]');
        }
    }

    /**
     * Play/Pause toggle
     */
    function togglePlay() {
        if (isPlaying) {
            audio.pause();
            isPlaying = false;
            updatePlayIcon();
            if (typeof Tracker !== 'undefined') {
                Tracker.trackMusic('music_pause', CONFIG.songs[currentSongIndex].title);
            }
        } else {
            audio.play()
                .then(() => {
                    isPlaying = true;
                    updatePlayIcon();
                    if (typeof Tracker !== 'undefined') {
                        Tracker.trackMusic('music_play', CONFIG.songs[currentSongIndex].title);
                    }
                })
                .catch(err => {
                    console.error("Audio playback failed:", err);
                });
        }
    }

    /**
     * Matrix tarzı yazı karıştırma efekti
     * @param {HTMLElement} element - Hedef element
     * @param {string} targetText - Hedef metin
     * @param {number} duration - Animasyon süresi (ms)
     */
    function scrambleText(element, targetText, duration) {
        const chars = CONFIG.scrambleChars;
        const steps = CONFIG.scrambleSteps;
        const interval = duration / steps;
        let step = 0;

        // Önceki interval'i temizle
        if (element.dataset.interval) {
            clearInterval(parseInt(element.dataset.interval));
        }

        // Önceki animasyondan kalan inline style varsa temizle
        element.style.removeProperty('color');

        const length = targetText.length;

        const timer = setInterval(() => {
            step++;
            const progress = step / steps;
            const revealCount = Math.floor(progress * length);

            let revealed = targetText.substring(0, revealCount);
            let scrambled = '';

            // Karıştırılan kısım
            for (let i = revealCount; i < length; i++) {
                scrambled += chars[Math.floor(Math.random() * chars.length)];
            }

            // Sadece karıştırılan kısma renk ver
            if (scrambled) {
                const scrambledEl = document.createElement('span');
                scrambledEl.style.color = CONFIG.accentColor;
                scrambledEl.textContent = scrambled;
                element.replaceChildren(revealed, scrambledEl);
            } else {
                element.textContent = revealed;
            }

            if (step >= steps) {
                clearInterval(timer);
                element.textContent = targetText;
            }
        }, interval);

        element.dataset.interval = timer.toString();
    }

    /**
     * Hedef metnin genişliğini ölç
     * @param {string} text - Ölçülecek metin
     * @returns {number} - Genişlik (px)
     */
    function measureTextWidth(text) {
        const tempSpan = document.createElement('span');
        tempSpan.className = elements.songTitle.className;
        tempSpan.style.cssText = 'position:absolute;visibility:hidden;height:auto;width:auto;white-space:nowrap;';
        tempSpan.textContent = text;

        document.body.appendChild(tempSpan);
        const width = tempSpan.offsetWidth;
        document.body.removeChild(tempSpan);

        return width;
    }

    /**
     * Şarkı değiştir
     */
    function switchSong() {
        // Mevcut şarkıyı durdur
        audio.pause();
        isPlaying = false;
        updatePlayIcon();

        // 1. Mevcut genişliği ölç ve sabitle
        const oldWidth = titleWrapper.offsetWidth;
        titleWrapper.style.width = oldWidth + 'px';

        // Index'i güncelle
        currentSongIndex = (currentSongIndex + 1) % CONFIG.songs.length;
        const newTitle = CONFIG.songs[currentSongIndex].title;

        // Yeni audio oluştur
        audio = new Audio(CONFIG.songs[currentSongIndex].path);
        audio.volume = CONFIG.defaultVolume;
        audio.addEventListener('ended', handleTrackEnd);

        // 2. Hedef genişliği ölç
        const newWidth = measureTextWidth(newTitle);

        // 3. Genişlik animasyonu
        void titleWrapper.offsetWidth; // Force reflow
        titleWrapper.style.width = newWidth + 'px';

        // 4. Yazı karıştırma animasyonu
        scrambleText(elements.songTitle, newTitle, CONFIG.scrambleDuration);

        if (typeof Tracker !== 'undefined') {
            Tracker.trackMusic('song_changed', newTitle);
        }

        // 5. Temizlik - genişliği auto'ya çevir
        setTimeout(() => {
            titleWrapper.style.width = 'auto';
        }, 750);
    }

    /**
     * Event listener'ları bağla
     */
    function bindEvents() {
        // Player controls tıklama (play/pause)
        if (elements.playerControls) {
            elements.playerControls.addEventListener('click', (e) => {
                e.preventDefault();
                togglePlay();
            });
        }

        // Şarkı değiştirme butonu
        if (elements.changeBtn) {
            elements.changeBtn.addEventListener('click', (e) => {
                e.stopPropagation();

                // Dönme animasyonu
                elements.changeBtn.classList.add('rotate-180');
                setTimeout(() => {
                    elements.changeBtn.classList.remove('rotate-180');
                }, 700);

                switchSong();
            });
        }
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

            if (!elements.songTitle) {
                console.warn('MusicPlayer: Song title element not found');
                return;
            }

            createTitleWrapper();
            initAudio();
            bindEvents();

            console.log('🎵 MusicPlayer initialized');
        },

        /**
         * Play/Pause
         */
        toggle: togglePlay,

        /**
         * Şarkı değiştir
         */
        next: switchSong,

        /**
         * Mevcut şarkı bilgisi
         */
        getCurrentSong: function () {
            return CONFIG.songs[currentSongIndex];
        },

        /**
         * Çalma durumu
         */
        isPlaying: function () {
            return isPlaying;
        }
    };
})();

// Sayfa yüklendiğinde başlat
document.addEventListener('DOMContentLoaded', () => {
    MusicPlayer.init();
});

/**
 * Güvenli HTML yardımcıları (XSS koruması)
 * innerHTML ile basılan şablonlarda API'den ya da kullanıcıdan gelen her değer bunlardan geçmelidir.
 */
// Metin ve tırnak içindeki öznitelik değerleri için
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"'`]/g, c => `&#${c.charCodeAt(0)};`);
}

// Bağlantılar için: javascript:, data: gibi adresler '#' olur
function safeUrl(value) {
    const text = String(value ?? '').trim();
    if (!text) return '#';
    try {
        const { protocol } = new URL(text, window.location.href);
        const allowed = ['http:', 'https:', 'mailto:', 'tel:', window.location.protocol];
        return escapeHtml(allowed.includes(protocol) ? text : '#');
    } catch {
        return '#';
    }
}

/**
 * Görselin kenarlarındaki en baskın rengi bulur.
 * Proje görselleri kırpılmadan gösterildiği için kalan boşluklar bu renkle doldurulur.
 * Görsel başka bir adresten geliyor ve okunamıyorsa null döner.
 */
function getEdgeColor(img) {
    const SIZE = 64;   // Görsel bu boyuta küçültülerek okunur
    const RING = 2;    // Kenardan içeri kaç piksel okunacağı
    const STEP = 16;   // Renkler gruplanırken her kanal 16'lık aralıklara bölünür

    const ratio = img.naturalWidth / img.naturalHeight;
    const w = ratio >= 1 ? SIZE : Math.max(1, Math.round(SIZE * ratio));
    const h = ratio >= 1 ? Math.max(1, Math.round(SIZE / ratio)) : SIZE;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    let pixels;
    try {
        pixels = ctx.getImageData(0, 0, w, h).data;
    } catch {
        return null;
    }

    // Kenar halkasındaki pikselleri benzer renk gruplarına ayır
    const groups = new Map();
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const onEdge = x < RING || y < RING || x >= w - RING || y >= h - RING;
            if (!onEdge) continue;

            const i = (y * w + x) * 4;
            if (pixels[i + 3] < 128) continue; // Saydam pikselleri sayma

            const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
            const key = `${Math.floor(r / STEP)},${Math.floor(g / STEP)},${Math.floor(b / STEP)}`;
            const group = groups.get(key) || { count: 0, r: 0, g: 0, b: 0 };
            group.count++;
            group.r += r;
            group.g += g;
            group.b += b;
            groups.set(key, group);
        }
    }

    // En kalabalık grubun ortalama rengi
    let best = null;
    groups.forEach(group => {
        if (!best || group.count > best.count) best = group;
    });
    if (!best) return null;

    const avg = c => Math.round(c / best.count);
    return `rgb(${avg(best.r)}, ${avg(best.g)}, ${avg(best.b)})`;
}

// Görsel yüklenince kenar rengini kendi arka planı yapar
function applyEdgeColor(img) {
    const apply = () => {
        const color = getEdgeColor(img);
        if (!color) return;
        img.style.backgroundColor = color;
        img.dispatchEvent(new Event('edgecolor'));
    };
    if (img.complete && img.naturalWidth) apply();
    else img.addEventListener('load', apply, { once: true });
}

/**
 * ui-renderer.js - UI Binding Layer
 * Grabs data from the API and populates the HTML DOM elements.
 */

const UiRenderer = {
    /**
     * Helper to safely set text content
     */
    setText(id, text) {
        const el = document.getElementById(id);
        if (el && text !== undefined && text !== null) {
            el.textContent = text;
        }
    },

    /**
     * Helper to safely set html content
     */
    setHtml(id, html) {
        const el = document.getElementById(id);
        if (el && html !== undefined && html !== null) {
            el.innerHTML = html;
        }
    },

    /**
     * Helper to safely set image src
     */
    setImage(id, url) {
        const el = document.getElementById(id);
        if (el && url) {
            el.src = ApiService.getImageUrl(url);
            // Optionally remove grayscale filter or skeleton class when loaded
        }
    },

    /**
     * Render the Hero/About section
     */
    renderProfile(profile) {
        if (!profile) return;

        // Use setHtml to preserve span styling
        this.setHtml('hero-title', `Hi, I'm <span class="text-accent">${escapeHtml(profile.fullname || profile.name || 'Eren Akıncı')}</span>`);

        const aboutText1 = document.getElementById('hero-about-1');
        if (aboutText1 && profile.bioShort) {
            aboutText1.textContent = profile.bioShort;
        }

        const aboutText2 = document.getElementById('hero-about-2');
        if (aboutText2 && profile.bioLong) {
            aboutText2.textContent = profile.bioLong;
        }

        // Handle Profile Image if provided and not empty
        if (profile.profileImage && profile.profileImage.trim() !== "") {
            this.setImage('hero-image', profile.profileImage);
        }
    },

    /**
     * Render the Statistics section
     */
    renderStats(stats) {
        const container = document.getElementById('stats-container');
        if (!container || !stats || stats.length === 0) return;

        let html = '';
        stats.forEach(stat => {
            html += `
            <div class="text-center basis-1/3 lg:basis-0 lg:flex-1 px-2">
                <p class="text-3xl sm:text-4xl font-black text-accent">${escapeHtml(stat.value)}</p>
                <p class="text-xs sm:text-sm text-gray-500 mt-1">${escapeHtml(stat.title)}</p>
            </div>`;
        });
        container.innerHTML = html;
    },

    /**
     * Render the Career Timeline Section
     */
    renderCareers(careers) {
        const container = document.getElementById('timeline-items-container');
        if (!container || !careers || careers.length === 0) return;

        let html = '';
        careers.forEach((career, index) => {
            const isLeft = index % 2 === 0; // Alternate sides

            // Format dates
            let dateStr = "";
            if (career.startDate) {
                const sDate = new Date(career.startDate);
                const sMonth = sDate.toLocaleString('default', { month: 'long' });
                const sYear = sDate.getFullYear();
                dateStr = `${sMonth} ${sYear}`;

                if (career.isCurrent || !career.endDate) {
                    dateStr += ` - Present`;
                } else {
                    const eDate = new Date(career.endDate);
                    const eMonth = eDate.toLocaleString('default', { month: 'long' });
                    const eYear = eDate.getFullYear();
                    dateStr += ` - ${eMonth} ${eYear}`;
                }
            } else {
                dateStr = career.dateRange || "Present";
            }

            const startYear = career.startDate ? new Date(career.startDate).getFullYear() : (career.year || "");

            // Material Icon mapping based on position or defaults
            const icon = career.icon || (isLeft ? 'rocket_launch' : 'trending_up');

            html += `
            <div class="group relative flex items-center ${!isLeft ? '' : 'justify-end'} timeline-item reveal" data-index="${index}">
                
                ${isLeft ? `
                <div class="w-1/2 pr-12 hidden md:block">
                    <div class="flex-grow rounded-lg border border-transparent bg-background-light/5 p-6 shadow-sm transition-transform duration-300 ease-in-out group-hover:scale-[1.02] group-hover:border-gray-200/10 group-hover:bg-background-light/10 text-left relative">
                        <div class="absolute top-1/2 -right-12 w-12 h-px bg-slate-200/20 group-hover:bg-accent/50 transition-colors"></div>
                        <p class="text-sm font-medium text-gray-400">${escapeHtml(dateStr)}</p>
                        <h3 class="mt-1 text-xl font-bold text-background-light">${escapeHtml(career.jobTitle || career.title || career.position || '')}</h3>
                        <p class="mt-1 text-base font-medium text-accent">${escapeHtml(career.companyName || career.company || '')}</p>
                        ${career.description ? `<p class="mt-4 text-gray-300 text-sm">${escapeHtml(career.description)}</p>` : ''}
                    </div>
                </div>
                ` : `
                <div class="w-1/2 pr-12 hidden md:flex items-center justify-end">
                    <span class="text-8xl font-black text-white/5 select-none font-display">${escapeHtml(startYear)}</span>
                </div>
                `}

                <div class="absolute left-2 md:left-1/2 md:-translate-x-1/2 top-8 md:top-1/2 md:-translate-y-1/2 z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-background-dark border border-slate-700 group-hover:border-accent group-hover:scale-110 transition-all duration-300 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                    <span class="material-symbols-outlined text-slate-400 group-hover:text-accent text-xl transition-colors">${escapeHtml(icon)}</span>
                </div>

                ${isLeft ? `
                <div class="w-1/2 pl-12 hidden md:flex items-center justify-start">
                    <span class="text-8xl font-black text-white/5 select-none font-display">${escapeHtml(startYear)}</span>
                </div>
                ` : `
                <div class="w-1/2 pl-12 hidden md:block">
                    <div class="flex-grow rounded-lg border border-transparent bg-background-light/5 p-6 shadow-sm transition-transform duration-300 ease-in-out group-hover:scale-[1.02] group-hover:border-gray-200/10 group-hover:bg-background-light/10 text-left relative">
                        <div class="absolute top-1/2 -left-12 w-12 h-px bg-slate-200/20 group-hover:bg-accent/50 transition-colors"></div>
                        <p class="text-sm font-medium text-gray-400">${escapeHtml(dateStr)}</p>
                        <h3 class="mt-1 text-xl font-bold text-background-light">${escapeHtml(career.jobTitle || career.title || career.position || '')}</h3>
                        <p class="mt-1 text-base font-medium text-accent">${escapeHtml(career.companyName || career.company || '')}</p>
                        ${career.description ? `<p class="mt-4 text-gray-300 text-sm">${escapeHtml(career.description)}</p>` : ''}
                    </div>
                </div>
                `}
            </div>
            `;
        });
        container.innerHTML = html;
    },

    /**
     * Render the Projects Section
     */
    renderProjects(projects) {
        const container = document.getElementById('projects-container');
        if (!container || !projects || projects.length === 0) return;

        let html = `
            <div class="absolute inset-0 z-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:10px_10px] pointer-events-none"></div>
        `;

        projects.forEach((proj, idx) => {
            const hasLink = proj.projectUrl || proj.githubUrl;
            const projectUrl = proj.projectUrl || proj.githubUrl || '#';
            const linkText = proj.projectUrl ? 'Visit Website' : (proj.githubUrl ? 'View Code' : 'Not Available');
            const images = proj.projectImages || [{ imageUrl: './assets/image/placeholder.png' }];
            const hasMultipleImages = images.length > 1;

            // Build Images HTML for slider
            let imagesHtml = '';
            let dotsHtml = `
            <div class="slider-dots absolute -bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-3 z-30">
            `;

            images.forEach((img, i) => {
                const isActive = i === 0;
                const srcPath = img.imageUrl || img.url;
                const fullImgSrc = srcPath ? ApiService.getImageUrl(srcPath) : './assets/image/placeholder.png';
                
                imagesHtml += `
                    <img class="absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ease-in-out opacity-${isActive ? '100 z-10' : '0 z-0'}" data-alt="${escapeHtml(proj.title)} image ${i + 1}" src="${escapeHtml(fullImgSrc)}" />
                `;

                dotsHtml += `
                    <div class="${isActive ? 'h-1.5 w-8 rounded-full bg-accent shadow-[0_0_8px_rgba(197,165,122,0.6)]' : 'h-1.5 w-1.5 rounded-full bg-slate-400/40 shadow-sm'} transition-all duration-500 ease-out backdrop-blur-[2px]"></div>
                `;
            });
            dotsHtml += `</div>`;

            html += `
            <article class="project-item relative" data-project-id="${escapeHtml(proj.id)}" data-project-title="${escapeHtml(proj.title)}">
                <div class="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-24 lg:px-8">
                    
                    <div class="order-2 flex flex-col justify-center lg:order-1 lg:col-span-4">
                        <p class="font-handwritten text-accent text-xl">// featured project</p>
                        <h3 class="mt-2 text-3xl font-bold text-slate-800 dark:text-slate-100 sm:text-4xl">${escapeHtml(proj.title)}</h3>
                        <p class="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                            ${escapeHtml(proj.description)}
                        </p>
                        <div class="mt-8">
                             <a id="project-link-${idx}" 
                                data-track-project="${escapeHtml(proj.title)}"
                                class="inline-flex items-center justify-center gap-2 rounded-md border-2 border-accent bg-transparent px-6 py-3 font-semibold text-accent transition-colors hover:bg-accent/10 focus:outline-none focus:ring-2 focus:ring-accent/80 focus:ring-offset-2 dark:focus:ring-offset-background-dark ${!hasLink ? 'opacity-50 cursor-not-allowed' : ''}"
                                href="${safeUrl(projectUrl)}" ${hasLink ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                                <svg class="h-5 w-5" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" viewBox="0 0 24 24" width="16" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path>
                                    <path d="M9 18c-4.51 2-5-2-7-2"></path>
                                </svg>
                                <span>${linkText}</span>
                            </a>
                        </div>
                    </div>
                    
                    <div class="order-1 flex flex-col justify-center lg:order-2 lg:col-span-8">
                        <div class="project-wrapper relative group">
                            <!-- Decorative Frames -->
                            <div class="decorative-frame absolute -inset-5 border-[6px] pointer-events-none z-20" style="transform-style: preserve-3d; border-radius: 2rem; border-color: rgba(202, 202, 202, 0.25);"></div>
                            <div class="decorative-frame absolute -inset-5 border-[6px] pointer-events-none z-20" style="transform-style: preserve-3d; border-radius: 2rem; border-color: rgba(202, 202, 202, 0.15);"></div>

                            <div class="tilt-card relative z-10 rounded-xl transition-transform duration-100 ease-out shadow-2xl shadow-slate-900/20" style="transform-style: preserve-3d;">
                                <div class="glare absolute inset-0 z-30 rounded-xl pointer-events-none mix-blend-overlay transition-opacity duration-300" style="opacity: 0;"></div>
                                <div class="group/slider relative">
                                    <!-- Navigation (tek görselde gösterilmez) -->
                                    ${hasMultipleImages ? `<button id="slider-prev-${idx}" class="slider-prev absolute top-1/2 -left-20 -translate-y-1/2 z-20 p-2 text-slate-400/50 hover:text-accent transition-all duration-300 hover:scale-110 hidden sm:block">
                                        <span class="material-symbols-outlined text-5xl font-light drop-shadow-lg select-none">chevron_left</span>
                                    </button>
                                    <button id="slider-next-${idx}" class="slider-next absolute top-1/2 -right-20 -translate-y-1/2 z-20 p-2 text-slate-400/50 hover:text-accent transition-all duration-300 hover:scale-110 hidden sm:block">
                                        <span class="material-symbols-outlined text-5xl font-light drop-shadow-lg select-none">chevron_right</span>
                                    </button>` : ''}

                                    <!-- Slider Container -->
                                    <div class="relative overflow-hidden rounded-xl aspect-[16/9] bg-[#0c1419]">
                                        <div class="absolute inset-0 z-10 bg-black/10 transition-colors duration-300 hover:bg-transparent pointer-events-none"></div>
                                        <div class="slider-texture absolute inset-0 z-[15] pointer-events-none opacity-20 mix-blend-overlay">
                                            <img src="assets/image/image_filter.png" class="w-full h-full object-cover" alt="">
                                        </div>
                                        <div class="slider-track relative w-full h-full">
                                            ${imagesHtml}
                                        </div>
                                    </div>
                                    ${hasMultipleImages ? dotsHtml : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </article>
            `;
        });

        container.innerHTML = html;
        container.querySelectorAll('.slider-track img').forEach(applyEdgeColor);
    },

    /**
     * Set up Contact Form
     */
    initContactForm(profileId) {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const btn = form.querySelector('button[type="submit"]');
            const originalText = btn.innerHTML;
            btn.innerHTML = '<span>Sending...</span><span class="material-symbols-outlined text-base animate-spin">refresh</span>';
            btn.disabled = true;

            const formData = new FormData(form);
            const data = Object.fromEntries(formData);

            const success = await ApiService.sendContactMessage(
                profileId,
                data.name,
                data.email,
                data.subject,
                data.message
            );

            if (success) {
                btn.innerHTML = '<span>Sent Successfully</span><span class="material-symbols-outlined text-base">check</span>';
                btn.classList.replace('bg-accent', 'bg-green-600');
                form.reset();

                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.classList.replace('bg-green-600', 'bg-accent');
                    btn.disabled = false;
                }, 3000);
            } else {
                btn.innerHTML = '<span>Failed</span><span class="material-symbols-outlined text-base">close</span>';
                btn.classList.replace('bg-accent', 'bg-red-600');

                setTimeout(() => {
                    btn.innerHTML = originalText;
                    btn.classList.replace('bg-red-600', 'bg-accent');
                    btn.disabled = false;
                }, 3000);
            }
        });
    },

    /**
     * Render the Social Icons mapping over array
     */
    renderSocials(socials) {
        const container = document.getElementById('social-icons-container');
        if (!container || !socials || socials.length === 0) return;

        let html = '';
        socials.forEach(s => {
            if (!s.url) return;
            
            // Pick SVG filename from API icon, fallback to platform name, fallback to default
            let svgName = '';
            if (s.icon && s.icon.trim() !== "") {
                svgName = s.icon.trim();
                // Ensure it has .svg extension
                if (!svgName.endsWith('.svg')) svgName += '.svg';
            } else {
                const p = s.platformName.toLowerCase();
                if (p.includes('github')) svgName = 'github.svg';
                else if (p.includes('linkedin')) svgName = 'linkedin.svg';
                else svgName = 'default.svg';
            }

            html += `
            <a class="hover:opacity-80 transition-all duration-300 transform hover:-translate-y-1 inline-block"
                id="social-link-${escapeHtml(s.platformName.toLowerCase().replace(/\s+/g, '-'))}"
                data-platform="${escapeHtml(s.platformName)}"
                data-social-id="${escapeHtml(s.id)}"
                href="${safeUrl(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(s.platformName)}">
                <img src="assets/svg/icons/${escapeHtml(svgName)}" alt="${escapeHtml(s.platformName)}" class="w-5 h-5 object-contain [filter:brightness(0)_saturate(100%)_invert(61%)_sepia(18%)_saturate(623%)_hue-rotate(152deg)_brightness(100%)_contrast(91%)] hover:[filter:brightness(0)_saturate(100%)_invert(67%)_sepia(24%)_saturate(684%)_hue-rotate(345deg)_brightness(94%)_contrast(89%)] transition-all duration-300" />
            </a>
            `;
        });
        container.innerHTML = html;
    },

    /**
     * Render Contact Detailed Information (Location, Email, Available)
     */
    renderContactInfo(profile) {
        const container = document.getElementById('contact-info-container');
        if (!container || !profile) return;

        const email = profile.email || "hello@domain.com";
        const location = profile.location || "Earth";
        const isAvailable = (profile.availabilityStatus || "").toLowerCase() === "available";

        let html = `
            <!-- Direct Contact Card -->
            <div class="p-8 rounded-2xl bg-white/[0.03] border border-white/[0.08] transition-all duration-300 hover:border-accent/30 hover:bg-white/[0.05] group">
                <div class="space-y-6">
                    <a href="mailto:${escapeHtml(email)}" class="flex items-center gap-4 group/item">
                        <div class="w-12 h-12 min-w-[3rem] rounded-xl bg-accent/15 flex items-center justify-center transition-all duration-300 group-hover:bg-accent/25">
                            <span class="material-symbols-outlined text-accent text-2xl">mail</span>
                        </div>
                        <div>
                            <p class="text-xs text-[#9db2b9] mb-0.5">E-posta</p>
                            <p class="text-white font-medium group-hover/item:text-accent transition-colors">${escapeHtml(email)}</p>
                        </div>
                    </a>

                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 min-w-[3rem] rounded-xl bg-accent/15 flex items-center justify-center transition-all duration-300 group-hover:bg-accent/25">
                            <span class="material-symbols-outlined text-accent text-2xl">location_on</span>
                        </div>
                        <div>
                            <p class="text-xs text-[#9db2b9] mb-0.5">Location</p>
                            <p class="text-white font-medium">${escapeHtml(location)}</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Availability -->
            <div class="p-8 flex-1 flex items-center rounded-2xl border ${isAvailable ? 'border-accent/30 bg-[linear-gradient(135deg,rgba(197,165,122,0.15),rgba(19,127,236,0.15))]' : 'border-gray-600/30 bg-gray-800/10'}">
                <div class="flex items-center gap-4">
                    <span class="relative flex h-4 w-4">
                        ${isAvailable ? `<span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>` : ''}
                        <span class="relative inline-flex rounded-full h-4 w-4 ${isAvailable ? 'bg-green-500' : 'bg-gray-500'}"></span>
                    </span>
                    <div>
                        <span class="${isAvailable ? 'text-green-400' : 'text-gray-400'} font-medium">${escapeHtml(profile.availabilityStatus || 'Unavailable')}</span>
                        <p class="text-[#9db2b9] text-sm">${isAvailable ? 'Available for new projects and opportunities.' : 'Currently not taking new projects.'}</p>
                    </div>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
    }
};

window.UiRenderer = UiRenderer;

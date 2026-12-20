/**
 * demo.js - Statik demo modu
 *
 * Site GitHub Pages'te (*.github.io) veya adrese ?demo eklenerek açıldığında
 * API yerine aşağıdaki verileri kullanır. Diğer ortamlarda hiçbir şey yapmaz.
 * api.js, tracker.js ve ui-renderer.js'den sonra, app.js'den önce yüklenmelidir.
 */
(function () {
    'use strict';

    const isDemo = window.location.hostname.endsWith('.github.io')
        || new URLSearchParams(window.location.search).has('demo');
    if (!isDemo) return;

    const image = (file, order) => ({ imageUrl: `assets/image/${file}`, displayOrder: order });

    const DATA = {
        profile: {
            fullname: 'Eren Akıncı',
            bioShort: 'Hey! I\'m Eren, a computer engineer from Türkiye. I love turning ideas into things people can click, play and break, mostly with C# and .NET.',
            bioLong: 'This is a static demo of my portfolio design. The full version gets its content from a .NET API and has its own admin panel.',
            email: 'eren.akinci.dev@gmail.com',
            location: 'Türkiye',
            availabilityStatus: 'Available',
            profileImage: ''
        },
        stats: [
            { title: 'On GitHub Since', value: '2022' },
            { title: 'Public Repos', value: '20+' },
            { title: 'Languages Used', value: '8' },
            { title: 'Featured Projects', value: '7' },
            { title: 'Frameworks Here', value: '0' },
            { title: 'Coffee', value: '∞' }
        ],
        careers: [
            { jobTitle: 'Data Science Intern', companyName: 'PXL Digital Solutions', startDate: '2025-08-15', endDate: '2025-09-15', description: 'Worked on an address matching problem for an AI competition. Normalized and split addresses into components, searched embedding vectors with FAISS, sped it up with inverted indexes on address components, and built a hybrid scoring algorithm combining both.' },
            { jobTitle: 'Software Development Intern', companyName: 'Üçkare Bilişim · Zirve Yazılım', startDate: '2025-06-15', endDate: '2025-07-15', description: 'Worked in the field with Zirve\'s technical support team, solving problems one-on-one with customers. Redesigned the company website with a modern, responsive interface and built its ASP.NET MVC admin panel.' }
        ],
        projects: [
            {
                id: 1,
                title: 'Portfolio Frontend',
                description: 'This very site and its admin panel, with hand-drawn details and animations. Written in plain HTML, Tailwind CSS and modular JavaScript, no framework.',
                githubUrl: 'https://github.com/Lawhoer/Portfolio_Frontend',
                projectImages: [image('portfolio1.png', 0), image('portfolio2.png', 1), image('portfolio3.png', 2)]
            },
            {
                id: 2,
                title: 'Portfolio API',
                description: 'The layered .NET 8 REST API behind this site. Manages profile, career and project content, and turns visitor interactions into analytics. JWT protected admin endpoints.',
                githubUrl: 'https://github.com/Lawhoer/Portfolio_Api',
                projectImages: [image('portfolioapi1.png', 0), image('portfolioapi2.png', 1)]
            },
            {
                id: 3,
                title: 'Sticker Print Helper',
                description: 'An Android app that finds stickers in PDFs and images, adds white borders and cut lines, arranges them on paper and exports a print-ready PDF. Works fully offline. Built with .NET MAUI.',
                githubUrl: 'https://github.com/Lawhoer/StickerBaskiYardimcisi-Tanitim',
                projectImages: [image('sticker1.png', 0), image('sticker2.png', 1), image('sticker3.png', 2)]
            },
            {
                id: 4,
                title: 'Minder',
                description: 'A simple, pastel Android planner. Notes line up on the day\'s timeline, important ones ring like an alarm clock, and a cat sleeps on the pink cushion up top. Built with .NET MAUI Blazor.',
                githubUrl: 'https://github.com/Lawhoer/Minder-Tanitim',
                projectImages: [image('minder1.png', 0)]
            },
            {
                id: 5,
                title: 'License Manager',
                description: 'A Windows app that generates signed license keys for desktop software. Each key is bound to one machine and verified offline. Built with .NET MAUI Blazor.',
                githubUrl: 'https://github.com/Lawhoer/LisansYoneticisi-Tanitim',
                projectImages: [image('lisans1.png', 0), image('lisans2.png', 1), image('lisans3.png', 2)]
            },
            {
                id: 6,
                title: 'ServisBy',
                description: 'A desktop program for motorcycle repair shops that keeps service records, customer accounts, stock and payments in one place. Built with .NET MAUI Blazor.',
                githubUrl: 'https://github.com/Lawhoer/ServisBy-Tanitim',
                projectImages: [image('servisby1.png', 0), image('servisby2.png', 1), image('servisby3.png', 2)]
            },
            {
                id: 7,
                title: 'Planned Agriculture App',
                description: 'An Android app that shows planting data on a map to help farmers plan production. Supported by the TÜBİTAK 2209-A program.',
                projectImages: [image('tubitak1.jpg', 0)]
            }
        ],
        socials: [
            { id: 1, platformName: 'GitHub', url: 'https://github.com/Lawhoer', icon: 'github' },
            { id: 2, platformName: 'LinkedIn', url: 'https://www.linkedin.com/in/eren-akinci/', icon: 'linkedin' }
        ]
    };

    // Veriler API yerine buradan gelir
    Object.assign(window.ApiService, {
        getProfile: async () => DATA.profile,
        getStats: async () => DATA.stats,
        getCareers: async () => DATA.careers,
        getProjects: async () => DATA.projects,
        getSocials: async () => DATA.socials,
        getImageUrl: (path) => path || ''
    });

    // Ziyaretçi takibi yapılmaz
    Object.assign(window.Tracker, { init() { }, track() { }, trackMusic() { } });

    // Demoda form mesajı API'ye göndermez, ziyaretçinin e-posta uygulamasını açar
    window.UiRenderer.initContactForm = () => {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(form));
            const subjectText = form.querySelector('select[name="subject"]')?.selectedOptions[0]?.textContent.trim() || 'Hello';
            const subject = data.name ? `${subjectText} - ${data.name}` : subjectText;
            const body = [data.message, data.email ? `\n\nReply to: ${data.email}` : ''].join('');
            window.location.href = `mailto:${DATA.profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        });
    };

    console.log('Demo mode: using static data.');
})();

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
            bioShort: 'Computer engineer building web applications, mobile apps and machine learning projects.',
            bioLong: 'This is a static demo of my portfolio design. The full version gets its content from a .NET API and has its own admin panel.',
            email: 'eren.akinci.dev@gmail.com',
            location: 'Türkiye',
            availabilityStatus: 'Available',
            profileImage: ''
        },
        stats: [
            { title: 'On GitHub Since', value: '2022' },
            { title: 'Public Repos', value: '15+' },
            { title: 'Languages Used', value: '8' },
            { title: 'Featured Projects', value: '5' },
            { title: 'Frameworks Here', value: '0' },
            { title: 'Coffee', value: '∞' }
        ],
        // Örnek kayıtlar, gerçek kariyer bilgisi değildir
        careers: [
            { jobTitle: 'Software Developer', companyName: 'Sample Company', startDate: '2025-09-01', endDate: null, description: 'Sample entry. In the full version, career records are managed from the admin panel.' },
            { jobTitle: 'Software Intern', companyName: 'Example Tech', startDate: '2024-07-01', endDate: '2024-09-01', description: 'Sample entry showing how a finished position looks on the timeline.' },
            { jobTitle: 'Computer Engineering', companyName: 'Sample University', startDate: '2021-09-01', endDate: '2025-06-01', description: 'Sample entry showing that education can be listed here too.' }
        ],
        projects: [
            {
                id: 1,
                title: 'Üçkare Bilişim',
                description: 'Corporate website with a custom content management panel, built with ASP.NET Core MVC and Entity Framework Core.',
                projectUrl: 'https://uckare.com',
                projectImages: [image('uckare1.png', 0), image('uckare2.png', 1), image('uckare3.png', 2)]
            },
            {
                id: 2,
                title: 'Help-Seeking Tweet Detection',
                description: 'A BERT based model that detects Turkish help-seeking posts on social media during disasters, with a Flask web interface.',
                githubUrl: 'https://github.com/Lawhoer/Identifying-Help-Seeking-Tweets-Using-BERT',
                projectImages: [image('bert1.png', 0)]
            },
            {
                id: 3,
                title: 'Planned Agriculture App',
                description: 'An Android app that shows planting data on a map to help farmers plan production. Supported by the TÜBİTAK 2209-A program.',
                projectImages: [image('tubitak1.jpg', 0)]
            },
            {
                id: 4,
                title: 'Short Movie',
                description: 'A short film website with mood based suggestions and an admin panel, built with ASP.NET Core MVC.',
                githubUrl: 'https://github.com/Lawhoer/ShortMovie',
                projectImages: [image('shortmovie1.jpg', 0), image('shortmovie2.jpg', 1), image('shortmovie3.jpg', 2)]
            },
            {
                id: 5,
                title: 'Path Studio',
                description: 'A browser based SVG editor with layers and hand-drawn brushes. The drawings on this page share the same style.',
                githubUrl: 'https://github.com/Lawhoer/Path_Generator',
                projectImages: [image('pathstudio1.png', 0)]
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

    // Form mesaj göndermez, bunu ziyaretçiye söyler
    window.UiRenderer.initContactForm = () => {
        const form = document.getElementById('contact-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = form.querySelector('button[type="submit"]');
            const originalHtml = btn.innerHTML;
            btn.innerHTML = '<span>Demo only, message not sent</span>';
            btn.disabled = true;
            setTimeout(() => {
                btn.innerHTML = originalHtml;
                btn.disabled = false;
            }, 3000);
        });
    };

    console.log('Demo mode: using static data.');
})();

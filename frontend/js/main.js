/**
 * main.js — Core Interactive UI Behavior (Sticky Header, Mobile Navigation Drawer,
 * Hero Slider, Counters, Accordions, Lightbox, Back-to-Top)
 */
document.addEventListener('DOMContentLoaded', () => {
    // 1. Sticky Header
    const header = document.querySelector('.main-header');
    if (header) {
        window.addEventListener('scroll', () => {
            header.classList.toggle('scrolled', window.scrollY > 50);
        });
    }

    // 2. Mobile Navigation Drawer & Dropdowns
    const mobileNavToggle = document.querySelector('.mobile-nav-toggle');
    const navMenu = document.querySelector('.nav-menu');
    const navOverlay = document.createElement('div');
    navOverlay.classList.add('nav-overlay');
    document.body.appendChild(navOverlay);

    function openMobileNav() {
        if (!mobileNavToggle || !navMenu) return;
        mobileNavToggle.classList.add('open');
        navMenu.classList.add('open');
        navOverlay.classList.add('active');
        document.body.classList.add('nav-open');
    }

    function closeMobileNav() {
        if (!mobileNavToggle || !navMenu) return;
        mobileNavToggle.classList.remove('open');
        navMenu.classList.remove('open');
        navOverlay.classList.remove('active');
        document.body.classList.remove('nav-open');
    }

    if (mobileNavToggle && navMenu) {
        mobileNavToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (navMenu.classList.contains('open')) closeMobileNav();
            else openMobileNav();
        });

        navOverlay.addEventListener('click', closeMobileNav);

        navMenu.querySelectorAll('.nav-link').forEach((link) => {
            link.addEventListener('click', (e) => {
                const parent = link.closest('.nav-item-dropdown');
                const href = link.getAttribute('href');
                if (parent && window.innerWidth <= 1200) {
                    if (href === '#' || e.target.classList.contains('fa-chevron-down') || e.target.tagName === 'I') {
                        e.preventDefault();
                        e.stopPropagation();
                        parent.classList.toggle('active-drop');
                        return;
                    }
                }
                closeMobileNav();
            });
        });

        navMenu.querySelectorAll('.dropdown-link').forEach((link) => {
            link.addEventListener('click', closeMobileNav);
        });

        navMenu.addEventListener('click', (e) => e.stopPropagation());
    }

    // 3. Highlight Active Link in Static Navigation
    const currentPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.nav-link, .dropdown-link').forEach((link) => {
        const href = (link.getAttribute('href') || '').split('?')[0].toLowerCase();
        if (href && href !== '#' && href === currentPath) {
            link.classList.add('active');
            const parentDropdown = link.closest('.nav-item-dropdown');
            if (parentDropdown) {
                parentDropdown.querySelector('.nav-link')?.classList.add('active');
            }
        }
    });

    // 4. Hero Slider (Auto-slide every 5 seconds, no side arrow buttons)
    let heroSlideInterval = null;
    window.initHeroSlider = () => {
        if (heroSlideInterval) {
            clearInterval(heroSlideInterval);
            heroSlideInterval = null;
        }

        const heroSlides = document.querySelectorAll('.hero-slide');
        if (!heroSlides.length) return;
        let currentSlide = 0;
        const heroSection = document.querySelector('.hero');
        let touchStartX = 0;

        function showSlide(index) {
            const slides = document.querySelectorAll('.hero-slide');
            if (!slides.length) return;
            slides.forEach((s) => s.classList.remove('active'));
            currentSlide = (index + slides.length) % slides.length;
            slides[currentSlide].classList.add('active');
        }

        function nextSlide() {
            if (document.querySelectorAll('.hero-slide').length <= 1) return;
            showSlide(currentSlide + 1);
        }
        function prevSlide() {
            if (document.querySelectorAll('.hero-slide').length <= 1) return;
            showSlide(currentSlide - 1);
        }
        function startInterval() {
            if (heroSlideInterval) {
                clearInterval(heroSlideInterval);
                heroSlideInterval = null;
            }
            if (document.querySelectorAll('.hero-slide').length > 1) {
                heroSlideInterval = setInterval(nextSlide, 5000);
            }
        }

        if (heroSection && !heroSection.dataset.touchBound) {
            heroSection.dataset.touchBound = '1';
            heroSection.addEventListener('touchstart', (e) => {
                touchStartX = e.changedTouches[0].screenX;
            }, { passive: true });
            heroSection.addEventListener('touchend', (e) => {
                const diff = touchStartX - e.changedTouches[0].screenX;
                if (Math.abs(diff) > 50) {
                    if (diff > 0) nextSlide();
                    else prevSlide();
                    startInterval();
                }
            }, { passive: true });
        }

        startInterval();
    };
    window.initHeroSlider();

    // 5. Stat Counter Animation (re-runnable after dynamic homepage stats update)
    window.runStatCounters = () => {
        document.querySelectorAll('.stat-number').forEach((stat) => {
            const rawTarget = parseInt(stat.getAttribute('data-target') || '0', 10);
            if (!rawTarget || Number.isNaN(rawTarget)) return;
            const suffix = stat.getAttribute('data-suffix') || (rawTarget >= 10 ? '+' : '');
            const duration = 1200;
            const step = Math.max(1, rawTarget / (duration / 16));
            let current = 0;

            const tick = () => {
                current += step;
                if (current < rawTarget) {
                    stat.textContent = Math.floor(current) + suffix;
                    requestAnimationFrame(tick);
                } else {
                    stat.textContent = rawTarget + suffix;
                }
            };
            tick();
        });
    };

    const statsSection = document.querySelector('.stats');
    if (statsSection) {
        let statsAnimated = false;
        const observer = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting && !statsAnimated) {
                statsAnimated = true;
                window.runStatCounters();
                observer.unobserve(statsSection);
            }
        }, { threshold: 0.2 });
        observer.observe(statsSection);
    }

    // 6. Accordions
    document.querySelectorAll('.accordion-header').forEach((header) => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const content = item.querySelector('.accordion-content');
            const isActive = item.classList.contains('active');
            document.querySelectorAll('.accordion-item').forEach((acc) => {
                acc.classList.remove('active');
                const c = acc.querySelector('.accordion-content');
                if (c) c.style.maxHeight = null;
            });
            if (!isActive && content) {
                item.classList.add('active');
                content.style.maxHeight = content.scrollHeight + 'px';
            }
        });
    });

    // 7. Generic Tabs
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');
    if (tabButtons.length && tabPanels.length) {
        tabButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                tabButtons.forEach((b) => b.classList.remove('active'));
                tabPanels.forEach((p) => p.classList.remove('active'));
                btn.classList.add('active');
                const target = document.getElementById(btn.getAttribute('data-tab'));
                if (target) target.classList.add('active');
            });
        });
    }

    // 8. Global Lightbox Binding
    window.bindLightbox = () => {
        const lightbox = document.querySelector('.lightbox');
        const lightboxImg = document.querySelector('.lightbox-img');
        const lightboxCaption = document.querySelector('.lightbox-caption');
        const lightboxClose = document.querySelector('.lightbox-close');
        if (!lightbox || !lightboxImg) return;

        document.querySelectorAll('.gallery-item').forEach((item) => {
            if (item.dataset.lightboxBound) return;
            item.dataset.lightboxBound = '1';
            item.addEventListener('click', () => {
                const img = item.querySelector('img');
                const cap = item.querySelector('.gallery-caption');
                if (!img) return;
                lightboxImg.src = img.src;
                if (lightboxCaption) lightboxCaption.textContent = cap ? cap.textContent : '';
                lightbox.style.display = 'flex';
                document.body.style.overflow = 'hidden';
            });
        });

        const closeLightbox = () => {
            lightbox.style.display = 'none';
            document.body.style.overflow = '';
        };
        if (lightboxClose && !lightboxClose.dataset.bound) {
            lightboxClose.dataset.bound = '1';
            lightboxClose.addEventListener('click', closeLightbox);
        }
        if (!lightbox.dataset.bound) {
            lightbox.dataset.bound = '1';
            lightbox.addEventListener('click', (e) => {
                if (e.target === lightbox) closeLightbox();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && lightbox.style.display === 'flex') closeLightbox();
            });
        }
    };
    window.bindLightbox();

    // 9. Back-to-Top Button
    const backToTopBtn = document.getElementById('backToTop');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            backToTopBtn.classList.toggle('show', window.scrollY > 400);
        });
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
});

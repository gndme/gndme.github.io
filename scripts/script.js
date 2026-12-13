/**
 * GNDME Application Orchestrator
 * Standalone script for minimalist pointer cursor, sticky glass header,
 * mobile navigation toggle, and journal topic filtering.
 */
document.addEventListener('DOMContentLoaded', function() {
    // 1. Minimalist Custom Cursor (Fine-Pointer Devices Only)
    const cursor = document.getElementById('cursor');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (cursor && finePointer) {
        document.body.classList.add('has-custom-cursor');

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const interactiveSelector = 'a[href], button:not([disabled]), input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';
        let targetX = -100;
        let targetY = -100;
        let currentX = -100;
        let currentY = -100;
        let animationFrame = 0;
        let hasMoved = false;

        function renderCursor() {
            const easing = reducedMotion ? 1 : 0.28;
            currentX += (targetX - currentX) * easing;
            currentY += (targetY - currentY) * easing;
            cursor.style.transform = 'translate3d(' + currentX + 'px, ' + currentY + 'px, 0) translate(-50%, -50%)';

            if (!reducedMotion && (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1)) {
                animationFrame = window.requestAnimationFrame(renderCursor);
            } else {
                animationFrame = 0;
            }
        }

        function queueCursorRender() {
            if (!animationFrame) animationFrame = window.requestAnimationFrame(renderCursor);
        }

        document.addEventListener('pointermove', function(e) {
            targetX = e.clientX;
            targetY = e.clientY;
            hasMoved = true;
            cursor.classList.add('is-visible');
            queueCursorRender();
        }, { passive: true });

        document.addEventListener('pointerover', function(e) {
            cursor.classList.toggle('hovering', Boolean(e.target.closest(interactiveSelector)));
        });

        document.addEventListener('pointerdown', function() {
            cursor.classList.add('is-pressed');
        });

        document.addEventListener('pointerup', function() {
            cursor.classList.remove('is-pressed');
        });

        document.addEventListener('pointercancel', function() {
            cursor.classList.remove('is-pressed');
        });

        document.documentElement.addEventListener('mouseleave', function() {
            cursor.classList.remove('is-visible', 'hovering', 'is-pressed');
        });

        document.documentElement.addEventListener('mouseenter', function() {
            if (hasMoved) cursor.classList.add('is-visible');
        });
    }

    // 2. Mobile Navigation Toggle
    const navToggle = document.querySelector('.nav-toggle');
    const primaryNav = document.querySelector('.primary-nav');
    if (navToggle && primaryNav) {
        function closeNav() {
            primaryNav.classList.remove('is-open');
            navToggle.setAttribute('aria-expanded', 'false');
            navToggle.textContent = 'Menu';
        }

        navToggle.addEventListener('click', function() {
            const isOpen = primaryNav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.textContent = isOpen ? 'Close' : 'Menu';
        });

        primaryNav.querySelectorAll('.nav-link').forEach(function(link) {
            link.addEventListener('click', closeNav);
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && primaryNav.classList.contains('is-open')) {
                closeNav();
                navToggle.focus();
            }
        });
    }

    // 3. Sticky Header Scroll State
    const siteHeader = document.querySelector('.site-header');
    if (siteHeader) {
        function syncHeaderScroll() {
            siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
        }
        syncHeaderScroll();
        window.addEventListener('scroll', syncHeaderScroll, { passive: true });
    }

    // 4. Journal Topic Filtering
    const journalFilters = document.querySelectorAll('.journal-filter');
    const journalEntries = document.querySelectorAll('.journal-entry');
    journalFilters.forEach(function(filterButton) {
        filterButton.addEventListener('click', function() {
            const selectedFilter = filterButton.dataset.filter;

            journalFilters.forEach(function(button) {
                const isSelected = button === filterButton;
                button.classList.toggle('is-active', isSelected);
                button.setAttribute('aria-pressed', String(isSelected));
            });

            journalEntries.forEach(function(entry) {
                const tags = (entry.dataset.tags || '').split(' ');
                entry.hidden = selectedFilter !== 'all' && !tags.includes(selectedFilter);
            });
        });
    });
});

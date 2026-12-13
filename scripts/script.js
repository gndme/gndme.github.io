/**
 * GNDME Application Orchestrator
 * Minimal standalone script for mobile navigation toggle and journal topic filtering.
 */
document.addEventListener('DOMContentLoaded', function() {
    // 1. Mobile Navigation Toggle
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

    // 2. Journal Topic Filtering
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

    // 3. Click-to-Zoom Lightbox for Case Study & Journal Screenshots
    const zoomableImages = document.querySelectorAll('.case-media img, .journal-proof img');
    if (zoomableImages.length > 0) {
        let backdrop = null;
        let lightboxImg = null;
        let lightboxCaption = null;
        let closeBtn = null;
        let lastFocused = null;

        function ensureLightbox() {
            if (backdrop) return;
            backdrop = document.createElement('div');
            backdrop.className = 'lightbox-backdrop';
            backdrop.setAttribute('role', 'dialog');
            backdrop.setAttribute('aria-modal', 'true');
            backdrop.setAttribute('aria-label', 'Enlarged screenshot');
            backdrop.hidden = true;

            const dialog = document.createElement('figure');
            dialog.className = 'lightbox-dialog';

            closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'lightbox-close';
            closeBtn.setAttribute('aria-label', 'Close enlarged image');
            closeBtn.textContent = '\u00d7';

            lightboxImg = document.createElement('img');
            lightboxImg.className = 'lightbox-img';
            lightboxImg.alt = '';

            lightboxCaption = document.createElement('figcaption');
            lightboxCaption.className = 'lightbox-caption';

            dialog.appendChild(lightboxImg);
            dialog.appendChild(lightboxCaption);
            backdrop.appendChild(closeBtn);
            backdrop.appendChild(dialog);
            document.body.appendChild(backdrop);

            function closeLightbox() {
                backdrop.hidden = true;
                document.body.style.overflow = '';
                if (lastFocused && typeof lastFocused.focus === 'function') {
                    lastFocused.focus();
                }
            }

            closeBtn.addEventListener('click', closeLightbox);
            backdrop.addEventListener('click', function(e) {
                if (e.target === backdrop) closeLightbox();
            });
            document.addEventListener('keydown', function(e) {
                if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
                    closeLightbox();
                }
            });
        }

        zoomableImages.forEach(function(img) {
            img.setAttribute('tabindex', '0');
            function openZoom() {
                ensureLightbox();
                lastFocused = document.activeElement;
                lightboxImg.src = img.currentSrc || img.src;
                lightboxImg.alt = img.alt || '';
                const fig = img.closest('figure');
                const cap = fig ? fig.querySelector('figcaption') : null;
                lightboxCaption.textContent = cap ? cap.textContent.trim() : (img.alt || '');
                backdrop.hidden = false;
                document.body.style.overflow = 'hidden';
                closeBtn.focus();
            }
            img.addEventListener('click', openZoom);
            img.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openZoom();
                }
            });
        });
    }

    // 4. One-Click Copy Email in Footer
    document.querySelectorAll('.footer-copy-btn[data-copy-email]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            const email = btn.getAttribute('data-copy-email');
            if (!email) return;
            const originalText = btn.textContent;
            function showCopied() {
                btn.textContent = 'Copied \u2713';
                setTimeout(function() {
                    btn.textContent = originalText;
                }, 2000);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(email).then(showCopied).catch(function() {
                    const ta = document.createElement('textarea');
                    ta.value = email;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); } catch (_) {}
                    document.body.removeChild(ta);
                    showCopied();
                });
            }
        });
    });
});

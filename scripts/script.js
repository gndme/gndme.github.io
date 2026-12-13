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
});

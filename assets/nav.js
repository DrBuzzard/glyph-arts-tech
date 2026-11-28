/* Shared interactions for every page:
   1. Mobile menu toggle (hamburger)
   2. SHOP_LOG terminal typing effect (only on pages that have it) */

// --- 1. Mobile menu toggle ---------------------------------------------------
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');

if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
        const isOpen = !mobileMenu.classList.contains('hidden');
        mobileMenu.classList.toggle('hidden');
        menuToggle.setAttribute('aria-expanded', String(!isOpen));
    });

    // Close the menu when a link inside it is tapped
    mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
            mobileMenu.classList.add('hidden');
            menuToggle.setAttribute('aria-expanded', 'false');
        });
    });
}

// --- 1b. Mark the current page in the nav -----------------------------------
(function () {
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('a.site-nav').forEach(function (a) {
        var target = (a.getAttribute('href') || '').toLowerCase();
        if (target === here) {
            a.setAttribute('aria-current', 'page');
            a.classList.remove('text-on-surface-variant');
            a.classList.add('text-on-surface', 'underline', 'underline-offset-[6px]', 'decoration-secondary');
        }
    });
})();

// --- 2. SHOP_LOG typing effect ----------------------------------------------
const commandLine = document.querySelector('.shop-log-cursor');
if (commandLine && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const originalText = commandLine.innerText;
    let charIndex = 0;

    function typeEffect() {
        if (charIndex < originalText.length) {
            commandLine.innerText = originalText.substring(0, charIndex + 1);
            charIndex++;
            setTimeout(typeEffect, 100 + Math.random() * 100);
        } else {
            setTimeout(() => {
                charIndex = 0;
                typeEffect();
            }, 3000);
        }
    }

    window.addEventListener('load', () => {
        commandLine.innerText = '';
        typeEffect();
    });
}

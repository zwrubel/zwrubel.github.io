const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#site-nav');

function setMenuOpen(isOpen) {
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menu.classList.toggle('is-open', isOpen);
}

menuButton.addEventListener('click', () => {
    setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});
menu.addEventListener('click', (event) => {
    if (event.target.closest('a:not([href^="#"])') && menu.classList.contains('is-open')) {
        menuButton.focus({ preventScroll: true });
        setMenuOpen(false);
    }
});
window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        menuButton.focus();
        setMenuOpen(false);
    }
});
document.querySelector('#year').textContent = new Date().getFullYear();

const sectionLinks = [document.querySelector('.brand'), ...menu.querySelectorAll('a[href^="#"]')];
const sections = sectionLinks.map((link) => document.getElementById(link.hash.slice(1)));
const header = document.querySelector('.site-header');

function updateCurrentSection() {
    const marker = header.offsetHeight + Math.min(window.innerHeight * 0.25, 180);
    header.classList.toggle('over-hero', sections[0].getBoundingClientRect().bottom > header.offsetHeight);
    let current = sections[0];
    for (const section of sections) {
        if (section.getBoundingClientRect().top <= marker) current = section;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1];
    }
    sectionLinks.forEach((link) => {
        if (link.hash === `#${current.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    });
}

let scrollUpdatePending = false;
window.addEventListener('scroll', () => {
    if (!scrollUpdatePending) {
        scrollUpdatePending = true;
        window.requestAnimationFrame(() => {
            updateCurrentSection();
            scrollUpdatePending = false;
        });
    }
}, { passive: true });
window.addEventListener('resize', updateCurrentSection);
updateCurrentSection();

// Animate section links without changing the browser's normal wheel or touch scrolling.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let scrollAnimation = null;

function cancelSectionScroll() {
    if (scrollAnimation !== null) {
        cancelAnimationFrame(scrollAnimation);
        scrollAnimation = null;
        document.documentElement.style.scrollBehavior = '';
    }
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;

    // Leave native navigation in place if the browser cannot update the URL.
    try {
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    } catch {
        return;
    }
    event.preventDefault();
    cancelSectionScroll();
    target.focus({ preventScroll: true });
    setMenuOpen(false);

    const start = window.scrollY;
    const destination = target.id === 'top' ? 0 : Math.max(0,
        Math.min(start + target.getBoundingClientRect().top - header.offsetHeight,
            document.documentElement.scrollHeight - window.innerHeight));
    const distance = destination - start;
    if (reducedMotion.matches || Math.abs(distance) < 1) {
        window.scrollTo({ top: destination, behavior: 'instant' });
        return;
    }

    const duration = Math.min(1000, Math.max(450, Math.abs(distance) * 0.45));
    let startedAt = null;
    document.documentElement.style.scrollBehavior = 'auto';

    function animate(time) {
        if (startedAt === null) startedAt = time;
        const progress = Math.min((time - startedAt) / duration, 1);
        const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
        window.scrollTo(0, start + distance * eased);
        if (progress < 1) {
            scrollAnimation = requestAnimationFrame(animate);
        } else {
            scrollAnimation = null;
            document.documentElement.style.scrollBehavior = '';
        }
    }
    scrollAnimation = requestAnimationFrame(animate);
});

window.addEventListener('wheel', cancelSectionScroll, { passive: true });
window.addEventListener('touchstart', cancelSectionScroll, { passive: true });
window.addEventListener('keydown', (event) => {
    if (['Tab', 'Escape', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
        cancelSectionScroll();
    }
});

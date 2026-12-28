// Shared site behaviour: light/dark theme and the mobile menu.
// Loaded in <head> on every page so the saved theme applies before first paint.
//
// The theme is remembered in three ways so it carries between the homepage and
// the dissertation page everywhere, including when the pages are opened as
// local files (file://), where browsers may not share localStorage:
//   1. localStorage  - normal case on the live site; also syncs open tabs
//   2. window.name   - survives same-tab navigation
//   3. ?theme=...    - added to links between the site's own pages
(function () {
    var KEY = 'theme';
    var NAME_PREFIX = 'nb-theme:';
    var root = document.documentElement;

    function valid(t) { return t === 'dark' || t === 'light' ? t : null; }

    function fromUrl() {
        var m = /[?&]theme=(dark|light)\b/.exec(location.search);
        return m ? m[1] : null;
    }
    function fromStorage() {
        try { return valid(localStorage.getItem(KEY)); } catch (e) { return null; }
    }
    function fromWindowName() {
        return window.name.indexOf(NAME_PREFIX) === 0 ? valid(window.name.slice(NAME_PREFIX.length)) : null;
    }

    function remember(theme) {
        try { localStorage.setItem(KEY, theme); } catch (e) {}
        window.name = NAME_PREFIX + theme;
    }

    var current = fromUrl() || fromStorage() || fromWindowName() || 'light';
    remember(current);

    function apply(theme) {
        current = theme;
        if (theme === 'dark') {
            root.setAttribute('data-theme', 'dark');
        } else {
            root.removeAttribute('data-theme');
        }
        var btn = document.getElementById('theme-btn');
        if (btn) {
            btn.textContent = theme === 'dark' ? '☀️' : '🌙';
            btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        }
    }

    // Links to the site's own pages (index.html, dissertation.html, ...)
    function isSitePage(a) {
        var href = a.getAttribute('href') || '';
        return /^[\w-]+\.html(\?[^#]*)?(#.*)?$/.test(href);
    }

    // Write the current theme into the site's own links so the next page opens in the same mode.
    function tagLinks() {
        document.querySelectorAll('a[href]').forEach(function (a) {
            if (!isSitePage(a)) return;
            var parts = a.getAttribute('href').split('#');
            var page = parts[0].split('?')[0];
            a.setAttribute('href', page + '?theme=' + current + (parts[1] !== undefined ? '#' + parts[1] : ''));
        });
    }

    window.toggleTheme = function () {
        var next = current === 'dark' ? 'light' : 'dark';
        remember(next);
        apply(next);
        tagLinks();
    };

    window.toggleMenu = function () {
        var nav = document.getElementById('nav-menu');
        if (nav) nav.classList.toggle('active');
    };

    // Apply immediately (no flash), then again once the button and links exist.
    apply(current);
    document.addEventListener('DOMContentLoaded', function () {
        apply(current);
        tagLinks();
        document.querySelectorAll('#nav-menu a').forEach(function (link) {
            link.addEventListener('click', function () {
                document.getElementById('nav-menu').classList.remove('active');
            });
        });
        // Tidy the address bar: drop ?theme=... once it has been read.
        if (fromUrl()) {
            try {
                history.replaceState(null, '', location.pathname + location.hash);
            } catch (e) {}
        }
    });

    // Keep other open tabs of the site in sync when the theme changes.
    window.addEventListener('storage', function (e) {
        if (e.key === KEY && valid(e.newValue)) {
            window.name = NAME_PREFIX + e.newValue;
            apply(e.newValue);
            tagLinks();
        }
    });

    // Back/forward cache: re-read the latest choice.
    window.addEventListener('pageshow', function () {
        var t = fromStorage() || fromWindowName() || current;
        apply(t);
        tagLinks();
    });
})();

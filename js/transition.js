(function () {
    var ORDER = ["home", "products", "docs", "dealers", "news"];
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var crossDocument = "PageRevealEvent" in window;
    var seen = Object.create(null);

    function pageKey(url) {
        var path = url.pathname.replace(/\/+$/, "") || "/";
        if (path === "/" || /\/index\.html$/i.test(path)) return "home";
        if (/\/products(?:\.html)?$/i.test(path)) return "products";
        if (/\/datasheet(?:\.html)?$/i.test(path)) return "docs";
        if (/\/dealers(?:\.html)?$/i.test(path)) return "dealers";
        if (path === "/news" || /\/news\.html$/i.test(path)) return "news";
        return path;
    }

    function direction(fromUrl, toUrl, navigationType, fromIndex, toIndex) {
        if (navigationType === "traverse" && typeof fromIndex === "number" && typeof toIndex === "number" && fromIndex !== toIndex) {
            return toIndex < fromIndex ? "back" : "forward";
        }
        var fromKey = pageKey(fromUrl);
        var toKey = pageKey(toUrl);
        var fromOrder = ORDER.indexOf(fromKey);
        var toOrder = ORDER.indexOf(toKey);
        if (fromKey === toKey) return "same";
        if (fromOrder !== -1 && toOrder !== -1) return toOrder < fromOrder ? "back" : "forward";
        return "forward";
    }

    function destination(anchor) {
        if (!anchor || anchor.hasAttribute("download")) return null;
        if (anchor.target && anchor.target !== "_self") return null;
        var url;
        try {
            url = new URL(anchor.href, location.href);
        } catch (error) {
            return null;
        }
        if (url.origin !== location.origin) return null;
        if (url.pathname.indexOf("/admin") === 0) return null;
        if (url.pathname === location.pathname && url.search === location.search) return null;
        return url;
    }

    function plainClick(event) {
        return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !event.defaultPrevented;
    }

    function remember(url) {
        var id = url.pathname + url.search;
        if (seen[id]) return;
        seen[id] = true;
        var link = document.createElement("link");
        link.rel = "prefetch";
        link.as = "document";
        link.href = id;
        document.head.appendChild(link);
    }

    if (crossDocument) {
        window.addEventListener("pageswap", function (event) {
            if (!event.viewTransition || !event.activation) return;
            var from = event.activation.from;
            var entry = event.activation.entry;
            var fromUrl = from && from.url ? new URL(from.url) : new URL(location.href);
            var toUrl = entry && entry.url ? new URL(entry.url) : null;
            var dir = toUrl ? direction(fromUrl, toUrl, event.activation.navigationType, from && from.index, entry && entry.index) : "forward";
            try {
                sessionStorage.setItem("vt-dir", dir);
            } catch (error) {}
            if (event.viewTransition.types) event.viewTransition.types.add(dir);
        });

        window.addEventListener("pagereveal", function (event) {
            if (!event.viewTransition) return;
            var dir = "forward";
            try {
                dir = sessionStorage.getItem("vt-dir") || dir;
                sessionStorage.removeItem("vt-dir");
            } catch (error) {}
            if (event.viewTransition.types) event.viewTransition.types.add(dir);
        });

        if (!navigator.connection || !navigator.connection.saveData) {
            var rules = document.createElement("script");
            rules.type = "speculationrules";
            rules.textContent = JSON.stringify({
                prerender: [{
                    where: {
                        and: [
                            { href_matches: "/*" },
                            { not: { href_matches: "/api/*" } },
                            { not: { href_matches: "/admin/*" } }
                        ]
                    },
                    eagerness: "moderate"
                }]
            });
            document.head.appendChild(rules);
        }
    } else if (!reduceMotion) {
        var arriving = "forward";
        try {
            arriving = sessionStorage.getItem("vt-dir") || "";
            sessionStorage.removeItem("vt-dir");
        } catch (error) {}
        if (arriving === "forward" || arriving === "back") {
            document.documentElement.classList.add(arriving === "back" ? "is-entering-back" : "is-entering");
        }

        document.addEventListener("animationend", function (event) {
            if (event.target !== document.body) return;
            document.documentElement.classList.remove("is-entering", "is-entering-back");
        });

        document.addEventListener("click", function (event) {
            var anchor = event.target.closest && event.target.closest("a[href]");
            var url = anchor && plainClick(event) ? destination(anchor) : null;
            if (!url || document.documentElement.classList.contains("is-leaving") || document.documentElement.classList.contains("is-leaving-back")) return;
            var dir = direction(new URL(location.href), url, "push");
            if (dir === "same") return;
            event.preventDefault();
            try {
                sessionStorage.setItem("vt-dir", dir);
            } catch (error) {}
            document.documentElement.classList.add(dir === "back" ? "is-leaving-back" : "is-leaving");
            window.setTimeout(function () {
                location.href = url.href;
            }, 360);
        });
    }

    document.addEventListener("pointerover", function (event) {
        var anchor = event.target.closest && event.target.closest("a[href]");
        var url = anchor ? destination(anchor) : null;
        if (url) remember(url);
    }, { passive: true });
})();

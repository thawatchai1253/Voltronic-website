(function () {
    var root = document.documentElement;
    var key = "voltronic-theme";
    var button = document.querySelector(".theme-toggle");
    var busy = false;

    if (!button) {
        return;
    }

    function theme() {
        return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    function paint() {
        var dark = theme() === "dark";
        button.setAttribute("aria-pressed", dark ? "true" : "false");
        button.setAttribute("aria-label", dark ? "เปลี่ยนเป็นธีมสว่าง" : "เปลี่ยนเป็นธีมมืด");
    }

    function apply(next) {
        if (next === "dark") {
            root.setAttribute("data-theme", "dark");
        } else {
            root.removeAttribute("data-theme");
        }
        try {
            localStorage.setItem(key, next);
        } catch (error) {}
        paint();
    }

    function reduced() {
        return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    function washTo(next) {
        var wash = document.createElement("div");
        wash.className = "theme-wash";
        wash.dataset.to = next;
        document.body.appendChild(wash);
        wash.getBoundingClientRect();
        wash.classList.add("is-covering");

        var swapped = false;
        function reveal() {
            if (swapped) {
                return;
            }
            swapped = true;
            apply(next);
            wash.classList.add("is-reveal");
            window.setTimeout(function () {
                wash.remove();
                busy = false;
            }, reduced() ? 0 : 460);
        }

        wash.addEventListener("transitionend", function (event) {
            if (event.propertyName === "opacity" && event.target === wash && !swapped) {
                reveal();
            }
        });
        window.setTimeout(reveal, 520);
    }

    function change(next) {
        if (busy || next === theme()) {
            return;
        }
        if (reduced()) {
            apply(next);
            return;
        }
        if (typeof document.startViewTransition === "function") {
            busy = true;
            window.setTimeout(function () {
                busy = false;
            }, 900);
            try {
                document.startViewTransition(function () {
                    apply(next);
                });
            } catch (error) {
                busy = false;
                apply(next);
            }
            return;
        }
        busy = true;
        washTo(next);
    }

    paint();
    button.addEventListener("click", function () {
        change(theme() === "dark" ? "light" : "dark");
    });
})();

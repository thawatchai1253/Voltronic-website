const toggle = document.querySelector(".nav-toggle");
const header = document.querySelector("header");

if(toggle && header){
    const nav = document.getElementById("site-nav");

    function setOpen(open){
        header.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", open ? "ปิดเมนู" : "เปิดเมนู");
    }

    toggle.addEventListener("click", function(){
        setOpen(!header.classList.contains("is-open"));
    });

    if(nav){
        nav.addEventListener("click", function(event){
            if(event.target.closest("a")){
                setOpen(false);
            }
        });
    }

    document.addEventListener("keydown", function(event){
        if(event.key === "Escape"){
            setOpen(false);
        }
    });

    window.addEventListener("resize", function(){
        if(window.innerWidth > 1180){
            setOpen(false);
        }
    });
}

function observeGlassSurfaces(elements) {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("glass-enter");
                observer.unobserve(entry.target);
            }
        });
    });
    elements.forEach(element => observer.observe(element));
    return observer;
}
observeGlassSurfaces(document.querySelectorAll(".site-foot"));

{
    const hoverMotion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const controls = "button:enabled:not(.pc-toggle), .btn, .chip, .foot-social a, .leaflet-bar a, .leaflet-popup-close-button, .fb-select, .pcard[role=button], .cat-band";
    document.addEventListener("pointermove", event => {
        if (!hoverMotion.matches || event.pointerType === "touch") return;
        const control = event.target.closest(controls);
        if (!control || control.matches('[aria-disabled="true"], .leaflet-disabled')) return;
        const lens = control.matches(".cat-band") ? control.querySelector(".cat-btn") : control;
        if (!lens) return;
        const bounds = control.getBoundingClientRect();
        lens.style.setProperty("--glint-x", (100 * (event.clientX - bounds.left) / bounds.width).toFixed(1) + "%");
        lens.style.setProperty("--glint-y", (100 * (event.clientY - bounds.top) / bounds.height).toFixed(1) + "%");
    }, { passive: true });
}

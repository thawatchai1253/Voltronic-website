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

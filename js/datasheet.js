(function(){
    const dialog = document.getElementById("sheet-zoom");
    const photo = dialog.querySelector("img");

    document.querySelectorAll(".sheet-open").forEach(function(button){
        button.addEventListener("click", function(){
            const img = button.querySelector("img");

            photo.src = img.currentSrc || img.src;
            photo.alt = img.alt;
            dialog.showModal();
        });
    });

    dialog.querySelector(".sheet-close").addEventListener("click", function(){
        dialog.close();
    });

    dialog.addEventListener("click", function(event){
        if(event.target === dialog){
            dialog.close();
        }
    });

    dialog.addEventListener("close", function(){
        photo.removeAttribute("src");
        photo.alt = "";
    });
})();

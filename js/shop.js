const PASTELS = ["#d5e5be", "#f5e7a6", "#c9d2f2", "#f7d2b8", "#f6c9cf"];

function baht(price){
    if(price == null || price === "") return "สอบถามราคา";
    return Number(price).toLocaleString("th-TH") + " ฿";
}

function card(product, index){
    const link = document.createElement("a");
    link.className = "scoop-card";
    link.style.setProperty("--i", String(index % 3));
    link.href = product.storeUrl || ("products.html#" + product.id);
    const tile = document.createElement("div");
    tile.className = "scoop-tile";
    tile.style.background = PASTELS[index % PASTELS.length];
    const img = document.createElement("img");
    img.alt = "";
    img.src = "products_img/shop/" + product.id + ".png";
    img.addEventListener("error", function(){
        img.src = "products_img/" + (product.image || (product.id + ".jpg"));
    });
    tile.append(img);
    const meta = document.createElement("div");
    meta.className = "scoop-meta";
    const name = document.createElement("span");
    name.textContent = product.name;
    const price = document.createElement("b");
    price.textContent = baht(product.price);
    meta.append(name, price);
    link.append(tile, meta);
    return link;
}

const grid = document.querySelector(".scoop-grid");
const count = document.querySelector(".scoop-count");

fetch("data/products.json?v=14")
    .then(function(response){ return response.json(); })
    .then(function(data){
        const products = (data.products || []).filter(function(item){
            return item && item.image;
        });
        count.textContent = products.length + " รายการ พร้อมให้ดูใกล้ ๆ กดที่สินค้าเพื่อสั่งซื้อหรือดูรายละเอียด";
        products.forEach(function(product, index){
            grid.append(card(product, index));
        });
        const cards = grid.querySelectorAll(".scoop-card");
        if(!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches){
            cards.forEach(function(node){ node.classList.add("is-in"); });
            return;
        }
        const observer = new IntersectionObserver(function(entries){
            entries.forEach(function(entry){
                if(entry.isIntersecting){
                    entry.target.classList.add("is-in");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.18 });
        cards.forEach(function(node){ observer.observe(node); });
    })
    .catch(function(){
        count.textContent = "โหลดรายการสินค้าไม่สำเร็จ";
    });

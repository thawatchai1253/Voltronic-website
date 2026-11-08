const PRODUCTS_URL = "data/products.json";
const IMAGE_FOLDER = "products_img/";
const IMAGE_TYPE = ".png";

const ALL_DESCRIPTION = "สินค้าทั้งหมดของ Voltronic น้ำมันเครื่อง น้ำมันเกียร์ และสารเติมแต่งเพิ่มประสิทธิภาพ คุณภาพสูงจากประเทศเยอรมัน";

// ภาพแกลลอนสำรอง แสดงเมื่อยังไม่มีไฟล์รูปของสินค้านั้น
const CAN_PLACEHOLDER = `
    <svg viewBox="0 0 60 100">
        <rect x="8" y="22" width="44" height="72" rx="8" fill="#fff"/>
        <rect x="20" y="8" width="20" height="16" rx="4" fill="#d9e3f3"/>
        <rect x="14" y="44" width="32" height="22" rx="4" fill="#0a4fd6"/>
    </svg>`;

let data = null;
let activeCategory = "all";
let visibleItems = [];
let openIndex = 0;

function pad(number){
    return String(number).padStart(2, "0");
}

function formatPrice(price){
    return Number(price).toLocaleString("en-US");
}

function categoryTitle(id){
    const category = data.categories.find(function(item){
        return item.id === id;
    });

    return category ? category.title : "";
}

function createBadges(product){
    let badges = "";

    if(product.isNew){
        badges += "<span class=\"new\">New</span>";
    }

    if(product.soldOut){
        badges += "<span class=\"soldout\">สินค้าหมดสต๊อก</span>";
    }

    return badges;
}

function storeUrlOf(product){
    return product.storeUrl || data.officialStoreUrl || "";
}

function createCard(product, order, label){
    const number = label || pad(data.products.indexOf(product) + 1);
    const classes = product.soldOut ? "pcard is-soldout" : "pcard";

    const badges = createBadges(product);

    let price = "<div class=\"pprice ask\">สอบถามราคา</div>";
    if(product.price){
        const unit = product.unit ? " <small>/ " + product.unit + "</small>" : "";
        price = "<div class=\"pprice\">" + formatPrice(product.price) + " ฿" + unit + "</div>";
    }

    const detail = "<p>" + product.description + "</p><span class=\"more-hint\">ดูรายละเอียด &rarr;</span>";

    return `
        <article class="${classes}" id="${product.id}" style="--i:${order}" tabindex="0" role="button" aria-haspopup="dialog">
            <div class="pcard-media">
                <span class="pcard-no">${number}</span>
                <div class="pcard-badges">${badges}</div>
                <img src="${IMAGE_FOLDER + product.id + IMAGE_TYPE}" alt="${product.name}" loading="lazy">
                <div class="pcard-more">${detail}</div>
            </div>
            <div class="pcard-body">
                <span class="pcard-cat">${categoryTitle(product.category)}</span>
                <h3>${product.name}</h3>
                ${price}
                <div class="pcard-desc">${detail}</div>
            </div>
        </article>`;
}

function usePlaceholder(img){
    const holder = document.createElement("div");

    holder.className = "pcard-ph";
    holder.innerHTML = CAN_PLACEHOLDER;
    img.replaceWith(holder);
}

function watchImages(container){
    container.querySelectorAll(".pcard-media img").forEach(function(img){
        if(img.complete && img.naturalWidth === 0){
            usePlaceholder(img);
        }else{
            img.addEventListener("error", function(){
                usePlaceholder(img);
            });
        }
    });
}

function renderTabs(){
    const tabs = document.getElementById("product-tabs");

    const items = [{ id: "all", title: "ทั้งหมด", count: data.products.length }].concat(
        data.categories.map(function(category){
            return {
                id: category.id,
                title: category.title,
                count: data.products.filter(function(product){
                    return product.category === category.id;
                }).length
            };
        })
    );

    tabs.innerHTML = items.map(function(item){
        const active = item.id === activeCategory ? " active" : "";

        return "<button class=\"tab" + active + "\" type=\"button\" data-category=\"" + item.id + "\">" + item.title + "<span>" + item.count + "</span></button>";
    }).join("");
}

function renderGrid(){
    const grid = document.getElementById("product-grid");

    const items = data.products.filter(function(product){
        return activeCategory === "all" || product.category === activeCategory;
    });

    visibleItems = items;
    grid.innerHTML = items.map(function(product, order){
        return createCard(product, order);
    }).join("");
    watchImages(grid);

    document.getElementById("product-counter").textContent = pad(items.length) + " / " + pad(data.products.length);

    const category = data.categories.find(function(item){
        return item.id === activeCategory;
    });
    document.getElementById("category-desc").textContent = category ? category.description : ALL_DESCRIPTION;
}

function setCategory(id, updateHash){
    activeCategory = id;
    renderTabs();
    renderGrid();

    if(updateHash){
        history.replaceState(null, "", id === "all" ? window.location.pathname : "#" + id);
    }
}

// รองรับลิงก์ products.html#engine-oil (เลือกหมวด) และ products.html#5w40 (เลื่อนไปที่สินค้า)
function applyHash(){
    const id = decodeURIComponent(window.location.hash.slice(1));

    if(!id){
        return;
    }

    const isCategory = data.categories.some(function(category){
        return category.id === id;
    });

    if(isCategory){
        setCategory(id, false);
        document.getElementById("catalog").scrollIntoView();
        return;
    }

    const isProduct = data.products.some(function(product){
        return product.id === id;
    });

    if(isProduct){
        setCategory("all", false);

        const target = document.getElementById(id);
        target.classList.add("is-target");
        target.scrollIntoView({ block: "center" });
    }
}

function showProduct(index){
    openIndex = (index + visibleItems.length) % visibleItems.length;

    const product = visibleItems[openIndex];
    const number = pad(data.products.indexOf(product) + 1);
    const dialog = document.getElementById("product-dialog");

    document.getElementById("dialog-media").innerHTML =
        "<span class=\"pcard-no\">" + number + "</span>" +
        "<div class=\"pcard-badges\">" + createBadges(product) + "</div>" +
        "<img src=\"" + IMAGE_FOLDER + product.id + IMAGE_TYPE + "\" alt=\"" + product.name + "\">";

    let price = "<div class=\"pdialog-price ask\">สอบถามราคา</div>";
    if(product.price){
        const unit = product.unit ? " <small>/ " + product.unit + "</small>" : "";
        price = "<div class=\"pdialog-price\">" + formatPrice(product.price) + " ฿" + unit + "</div>";
    }

    const storeUrl = storeUrlOf(product);
    const buy = storeUrl
        ? "<a class=\"btn\" href=\"" + storeUrl + "\" target=\"_blank\" rel=\"noopener\">สั่งซื้อที่ Official Store &nearr;</a>"
        : "<a class=\"btn\" href=\"https://lin.ee/T39cwXg\" target=\"_blank\" rel=\"noopener\">สอบถามสั่งซื้อทาง LINE</a>";

    document.getElementById("dialog-info").innerHTML = `
        <span class="pdialog-cat">${categoryTitle(product.category)}</span>
        <h2>${product.name}</h2>
        ${price}
        <p class="pdialog-desc">${product.description}</p>
        <div class="pdialog-actions">
            ${buy}
            <a class="btn outline" href="datasheet.html">ดู Data Sheet</a>
        </div>
        <div class="pdialog-nav">
            <button type="button" data-nav="prev" aria-label="สินค้าก่อนหน้า">&larr;</button>
            <span>${pad(openIndex + 1)} / ${pad(visibleItems.length)}</span>
            <button type="button" data-nav="next" aria-label="สินค้าถัดไป">&rarr;</button>
        </div>`;

    watchImages(dialog);
}

function openProduct(id){
    const index = visibleItems.findIndex(function(product){
        return product.id === id;
    });

    if(index === -1){
        return;
    }

    const dialog = document.getElementById("product-dialog");

    showProduct(index);

    if(!dialog.open){
        dialog.showModal();
        document.body.classList.add("modal-open");
    }
}

// แสงสะท้อนตามตำแหน่งเมาส์บนการ์ด
function moveSpotlight(event){
    const card = event.target.closest(".pcard");

    if(!card){
        return;
    }

    const rect = card.querySelector(".pcard-media").getBoundingClientRect();
    card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
    card.style.setProperty("--my", (event.clientY - rect.top) + "px");
}

// สินค้าใหม่ในหน้าแรก คลิกแล้วไปที่สินค้านั้นในหน้าสินค้า
function renderFeatured(){
    const grid = document.getElementById("featured-grid");

    // สินค้าใหม่: ใช้ isNew ใน JSON ถ้ามี ไม่มีก็ใช้ 3 รุ่นนี้
    const NEW_IDS = ["5w40", "0w20", "5w30"];
    const items = data.products.filter(function(product){
        return product.isNew || NEW_IDS.indexOf(product.id) >= 0;
    });

    grid.innerHTML = items.map(function(product, order){
        return createCard(product, order, pad(order + 1));
    }).join("");

    watchImages(grid);

    function openInProductsPage(card){
        window.location.href = "products.html#" + card.id;
    }

    grid.addEventListener("mousemove", moveSpotlight);

    grid.addEventListener("click", function(event){
        const card = event.target.closest(".pcard");

        if(card){
            openInProductsPage(card);
        }
    });

    grid.addEventListener("keydown", function(event){
        const card = event.target.closest(".pcard");

        if(card && event.target === card && (event.key === "Enter" || event.key === " ")){
            event.preventDefault();
            openInProductsPage(card);
        }
    });
}

function setupProducts(){
    const grid = document.getElementById("product-grid");
    const tabs = document.getElementById("product-tabs");

    tabs.addEventListener("click", function(event){
        const tab = event.target.closest(".tab");

        if(tab){
            setCategory(tab.dataset.category, true);
        }
    });

    grid.addEventListener("mousemove", moveSpotlight);

    // คลิกการ์ด (หรือกด Enter / Space) เพื่อเปิดรายละเอียดสินค้า
    const dialog = document.getElementById("product-dialog");

    grid.addEventListener("click", function(event){
        const card = event.target.closest(".pcard");

        if(card){
            openProduct(card.id);
        }
    });

    grid.addEventListener("keydown", function(event){
        const card = event.target.closest(".pcard");

        if(card && event.target === card && (event.key === "Enter" || event.key === " ")){
            event.preventDefault();
            openProduct(card.id);
        }
    });

    dialog.addEventListener("click", function(event){
        if(event.target === dialog || event.target.closest(".pdialog-close")){
            dialog.close();
            return;
        }

        const nav = event.target.closest("[data-nav]");

        if(nav){
            showProduct(openIndex + (nav.dataset.nav === "next" ? 1 : -1));
        }
    });

    dialog.addEventListener("keydown", function(event){
        if(event.key === "ArrowRight"){
            showProduct(openIndex + 1);
        }

        if(event.key === "ArrowLeft"){
            showProduct(openIndex - 1);
        }
    });

    dialog.addEventListener("close", function(){
        document.body.classList.remove("modal-open");
    });

    window.addEventListener("hashchange", applyHash);

    setCategory("all", false);
    applyHash();
}

function createSitemapGroup(category, products){
    const items = products
        .filter(function(product){
            return product.category === category.id;
        })
        .sort(function(a, b){
            return a.sitemapOrder - b.sitemapOrder;
        })
        .map(function(product){
            return "<li><a href=\"products.html#" + product.id + "\">" + product.sitemapTitle + "</a></li>";
        })
        .join("");

    return `
                    <div class="sm-group">
                        <h3>${category.title}</h3>
                        <ul>${items}</ul>
                    </div>`;
}

function renderSitemap(){
    const target = document.getElementById("sitemap-list");

    target.innerHTML = ["left", "right"].map(function(side){
        const groups = data.categories
            .filter(function(category){
                return category.sitemapColumn === side;
            })
            .map(function(category){
                return createSitemapGroup(category, data.products);
            })
            .join("");

        return "<div class=\"sm-col\">" + groups + "</div>";
    }).join("");
}

function showError(){
    const box = document.getElementById("product-grid") || document.getElementById("sitemap-list") || document.getElementById("featured-grid");

    if(box){
        box.innerHTML = "<div class=\"wrap\"><p class=\"sub\">ไม่สามารถโหลดข้อมูลสินค้าได้ กรุณาเปิดเว็บผ่านเซิร์ฟเวอร์ (เช่น Live Server)</p></div>";
    }
}

fetch(PRODUCTS_URL)
    .then(function(response){
        return response.json();
    })
    .then(function(json){
        data = json;

        if(document.getElementById("product-grid")){
            setupProducts();
        }

        if(document.getElementById("sitemap-list")){
            renderSitemap();
        }

        if(document.getElementById("featured-grid")){
            renderFeatured();
        }
    })
    .catch(showError);


/* =====================================================================
   ส่วนหน้าสินค้า (คารูเซล + ตัวกรอง + หน้ารายละเอียด)
   ครอบด้วย (function(){ ... })() เพื่อไม่ให้ชื่อตัวแปร/ฟังก์ชันชนกับด้านบน
   ทำงานเฉพาะหน้าที่มี #product-list (products.html)
   ===================================================================== */
(function(){
if(!document.getElementById("product-list")){
    return;
}

const PRODUCTS_URL = "data/products.json";
const IMAGE_FOLDER = "products_img/";
const IMAGE_TYPE = ".png";
const LINE_URL = "https://lin.ee/T39cwXg";

// ชื่อไฟล์รูปที่ไม่ตรงกับ id ของสินค้า (ไม่รวมนามสกุล)
const IMAGE_NAMES = {
    "c-red": "super-c-plus",
    "c-black": "c-plus",
    "c-blue": "c-plus-blue",
    "cvt-3": "atf-cvt3",
    "9k2": "atf-9k2",
    "9k8": "atf-9k8",
    "dsg": "atf-dsg-dcg"
};

// รูปสินค้า: ใช้ฟิลด์ "image" (ชื่อไฟล์เต็ม) ถ้ามี ไม่มีก็ใช้ชื่อจาก IMAGE_NAMES หรือ id + นามสกุล
function getImageSrc(product){
    const file = product.image || ((IMAGE_NAMES[product.id] || product.id) + IMAGE_TYPE);
    return encodeURI(IMAGE_FOLDER + file);
}

// ภาพแกลลอนสำรอง แสดงเมื่อยังไม่มีไฟล์รูปของสินค้านั้น
const CAN_PLACEHOLDER = `
    <svg viewBox="0 0 60 100">
        <rect x="8" y="22" width="44" height="72" rx="8" fill="#fff"/>
        <rect x="20" y="8" width="20" height="16" rx="4" fill="#d9e3f3"/>
        <rect x="14" y="44" width="32" height="22" rx="4" fill="#0a4fd6"/>
    </svg>`;

function formatPrice(price){
    return Number(price).toLocaleString("en-US");
}

/* ---------- การ์ดสินค้า ---------- */

function createCard(product, index, category){
    const classes = product.soldOut ? "pc is-soldout" : "pc";
    const num = String(index + 1).padStart(2, "0");
    const panelId = "panel-" + product.id;

    let badges = "";
    if(product.isNew){
        badges += "<span class=\"new\">New</span>";
    }
    if(product.soldOut){
        badges += "<span class=\"soldout\">สินค้าหมดสต๊อก</span>";
    }
    if(badges){
        badges = "<div class=\"pc-badges\">" + badges + "</div>";
    }

    let priceText = "สอบถามราคา";
    let priceHtml = "<div class=\"price ask\">สอบถามราคา</div>";
    if(product.price){
        const unit = product.unit ? " / " + product.unit : "";
        priceText = formatPrice(product.price) + " ฿" + unit;
        priceHtml = "<div class=\"price\">" + formatPrice(product.price) + " ฿" +
            (product.unit ? " <small>/ " + product.unit + "</small>" : "") + "</div>";
    }

    const imageSrc = getImageSrc(product);

    // เนื้อหาในแผงการ์ด: แค่คำอธิบาย + ปุ่มเปิดหน้ารายละเอียด
    let body = "";
    if(product.description){
        body += "<p class=\"pc-desc\">" + escapeHtml(product.description) + "</p>";
    }
    body += "<button class=\"pc-more\" type=\"button\" data-detail=\"" + escapeHtml(product.id) + "\">ดูรายละเอียดสินค้า <span aria-hidden=\"true\">&rarr;</span></button>";

    let buttons = "";
    buttons += "<a class=\"btn outline\" href=\"" + LINE_URL + "\" target=\"_blank\" rel=\"noopener\">สอบถามทาง LINE</a>";

    return `
                <article class="${classes}" id="${product.id}">
                    <div class="pc-main">
                        <div class="pc-media">
                            <img src="${imageSrc}" alt="${product.name}" loading="lazy" draggable="false">
                            ${badges}
                            <button class="pc-toggle" type="button" aria-expanded="false" aria-controls="${panelId}" aria-label="ดูรายละเอียด ${product.name}"></button>
                        </div>
                        <div class="pc-panel" id="${panelId}">
                            <div class="pc-panel-in">
                                <span class="pc-meta">${category.title}${product.code ? " · รหัส " + escapeHtml(product.code) : ""}</span>
                                <div class="pc-body">${body}</div>
                                <div class="pc-foot">
                                    ${priceHtml}
                                    <div class="pc-cta">${buttons}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="pc-info">
                        <h3>${product.name}</h3>
                        <span class="pc-num">${num}</span>
                        <p class="pc-sub">${priceText}</p>
                    </div>
                </article>`;
}

// แทนที่เฉพาะรูป (ไม่ลบปุ่มที่อยู่ในพื้นที่เดียวกัน)
function usePlaceholder(img){
    img.insertAdjacentHTML("beforebegin", CAN_PLACEHOLDER);
    img.remove();
}

function watchImages(container){
    container.querySelectorAll(".pc-media img").forEach(function(img){
        if(img.complete && img.naturalWidth === 0){
            usePlaceholder(img);
        }else{
            img.addEventListener("error", function(){
                usePlaceholder(img);
            });
        }
    });
}

/* ---------- เปิด/ปิดการ์ด ---------- */

function trackPadding(track){
    return parseFloat(getComputedStyle(track).paddingLeft) || 0;
}

function scrollToCard(card){
    const track = card.closest(".pcar-track");

    function go(){
        track.scrollTo({
            left: Math.max(0, card.offsetLeft - trackPadding(track)),
            behavior: "smooth"
        });
    }

    go();

    // การ์ดกำลังขยายความกว้าง: เลื่อนซ้ำอีกครั้งเมื่อขยายเสร็จ
    card.addEventListener("transitionend", function done(e){
        if(e.target === card && e.propertyName === "flex-basis"){
            card.removeEventListener("transitionend", done);
            go();
        }
    });
}

function closeCard(card){
    const track = card.closest(".pcar-track");
    card.classList.remove("is-open");
    card.querySelector(".pc-toggle").setAttribute("aria-expanded", "false");
    if(track && !track.querySelector(".pc.is-open")){
        track.classList.remove("has-open");
    }
}

function closeAll(except){
    document.querySelectorAll(".pc.is-open").forEach(function(card){
        if(card !== except){
            closeCard(card);
        }
    });
}

function openCard(card){
    const track = card.closest(".pcar-track");
    closeAll(card);
    card.classList.add("is-open");
    card.querySelector(".pc-toggle").setAttribute("aria-expanded", "true");
    track.classList.add("has-open");
    scrollToCard(card);
}

/* ---------- carousel ---------- */

function setupCarousel(car, signal){
    const track = car.querySelector(".pcar-track");
    const bar = car.querySelector(".pcar-bar");
    const cards = Array.prototype.slice.call(track.children);

    // เส้น dash แสดงตำแหน่ง (เหมือนตัวอย่าง)
    bar.innerHTML = cards.map(function(card, i){
        return "<button class=\"pcar-dash\" type=\"button\" aria-label=\"ไปที่สินค้าลำดับที่ " + (i + 1) + "\"></button>";
    }).join("");
    const dashes = Array.prototype.slice.call(bar.children);

    let ticking = false;

    function update(){
        ticking = false;

        const scrollable = track.scrollWidth > track.clientWidth + 2;
        bar.hidden = !scrollable;

        const left = track.scrollLeft + trackPadding(track);
        let index = cards.findIndex(function(card){
            return card.offsetLeft + card.offsetWidth / 2 > left;
        });
        if(index < 0 || track.scrollLeft + track.clientWidth >= track.scrollWidth - 4){
            index = cards.length - 1;
        }

        dashes.forEach(function(dash, i){
            dash.classList.toggle("active", i === index);
        });
    }

    track.addEventListener("scroll", function(){
        if(!ticking){
            ticking = true;
            requestAnimationFrame(update);
        }
    }, { passive: true });
    window.addEventListener("resize", update, { signal: signal });

    dashes.forEach(function(dash, i){
        dash.addEventListener("click", function(){
            track.scrollTo({
                left: Math.max(0, cards[i].offsetLeft - trackPadding(track)),
                behavior: "smooth"
            });
        });
    });

    // คลิกที่รูปการ์ด (หรือปุ่ม +/×) = เปิด/ปิดแผงรายละเอียด
    track.addEventListener("click", function(e){
        const media = e.target.closest(".pc-media");
        if(!media){
            return;
        }
        const card = media.closest(".pc");
        if(card.classList.contains("is-open")){
            closeCard(card);
        }else{
            openCard(card);
        }
    });

    // ลากด้วยเมาส์เพื่อเลื่อน (จอสัมผัสใช้การปัดตามปกติ)
    let down = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;

    track.addEventListener("pointerdown", function(e){
        if(e.pointerType !== "mouse" || e.button !== 0){
            return;
        }
        down = true;
        moved = false;
        startX = e.clientX;
        startLeft = track.scrollLeft;
    });

    window.addEventListener("pointermove", function(e){
        if(!down){
            return;
        }
        const dx = e.clientX - startX;
        if(!moved && Math.abs(dx) > 5){
            moved = true;
            track.classList.add("is-drag");
        }
        if(moved){
            track.scrollLeft = startLeft - dx;
        }
    }, { signal: signal });

    window.addEventListener("pointerup", function(){
        if(!down){
            return;
        }
        down = false;
        track.classList.remove("is-drag");
    }, { signal: signal });

    // ถ้าเพิ่งลาก ไม่นับเป็นการคลิก
    track.addEventListener("click", function(e){
        if(moved){
            e.stopPropagation();
            e.preventDefault();
            moved = false;
        }
    }, true);

    update();
}

function initCarousels(container, signal){
    container.querySelectorAll(".pcar").forEach(function(car){
        setupCarousel(car, signal);
    });

    if(!escBound){
        escBound = true;
        document.addEventListener("keydown", function(e){
            if(e.key === "Escape"){
                closeAll();
            }
        });
    }
}

/* ---------- ตัวกรอง / ค้นหา (ค้นหา + หมวดหมู่) ---------- */

const filterState = { q: "", category: "" };
let allData = null;
let viewAbort = null;
let escBound = false;

function escapeHtml(text){
    return String(text).replace(/[&<>"']/g, function(c){
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
}

function normalizeText(text){
    return String(text).toLowerCase().replace(/-/g, "");
}

function matchesQuery(product, query){
    const terms = normalizeText(query).split(/\s+/).filter(Boolean);
    if(!terms.length){
        return true;
    }

    const hay = normalizeText([
        product.name,
        product.code,
        product.description,
        (product.features || []).join(" "),
        product.sitemapTitle
    ].join(" "));

    return terms.every(function(term){
        return hay.indexOf(term) >= 0;
    });
}

function isFilterActive(){
    return !!(filterState.q.trim() || filterState.category);
}

function filterProducts(products){
    return products.filter(function(product){
        if(filterState.category && product.category !== filterState.category){
            return false;
        }
        return matchesQuery(product, filterState.q);
    });
}

function buildFilterBar(data){
    const bar = document.getElementById("filter-bar");
    if(!bar){
        return;
    }

    const catOptions = data.categories.map(function(category){
        const count = data.products.filter(function(product){
            return product.category === category.id;
        }).length;

        return "<option value=\"" + escapeHtml(category.id) + "\">" +
            escapeHtml(category.title) + " (" + count + ")</option>";
    }).join("");

    bar.innerHTML = `
        <div class="wrap">
            <div class="fb-row">
                <label class="fb-search">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
                    <input id="fb-q" type="search" placeholder="ค้นหาสินค้า เช่น 5W-40, เกียร์" autocomplete="off" aria-label="ค้นหาสินค้า">
                </label>
                <label class="fb-select">
                    <span>หมวดหมู่</span>
                    <select id="fb-cat" aria-label="หมวดหมู่สินค้า">
                        <option value="">ทั้งหมด</option>
                        ${catOptions}
                    </select>
                </label>
                <span class="fb-count" id="fb-count" aria-live="polite"></span>
                <button class="fb-reset" id="fb-reset" type="button" hidden>ล้างตัวกรอง</button>
            </div>
        </div>`;

    const input = document.getElementById("fb-q");
    const select = document.getElementById("fb-cat");
    const reset = document.getElementById("fb-reset");
    let timer = null;

    input.addEventListener("input", function(){
        clearTimeout(timer);
        timer = setTimeout(function(){
            filterState.q = input.value;
            applyFilters();
        }, 180);
    });

    select.addEventListener("change", function(){
        filterState.category = select.value;
        applyFilters();
    });

    reset.addEventListener("click", function(){
        filterState.q = "";
        filterState.category = "";
        input.value = "";
        select.value = "";
        applyFilters();
    });
}

function applyFilters(){
    const filtered = filterProducts(allData.products);
    const active = isFilterActive();
    const count = document.getElementById("fb-count");
    const reset = document.getElementById("fb-reset");

    if(count){
        count.textContent = (active ? "พบ " : "ทั้งหมด ") + filtered.length + " รายการ";
    }
    if(reset){
        reset.hidden = !active;
    }

    renderProducts({ categories: allData.categories, products: filtered }, active);
}

/* ---------- หน้าสินค้า ---------- */

function renderProducts(data, active){
    const list = document.getElementById("product-list");

    // ล้าง listener ของ carousel รอบก่อน (กันซ้อนเมื่อกรองใหม่)
    if(viewAbort){
        viewAbort.abort();
    }
    viewAbort = new AbortController();

    const categories = data.categories.filter(function(category){
        return !active || data.products.some(function(product){
            return product.category === category.id;
        });
    });

    if(!categories.length){
        list.innerHTML = "<div class=\"wrap\"><div class=\"pc-empty\"><p>ไม่พบสินค้าที่ตรงกับเงื่อนไข</p><p class=\"sub\">ลองเปลี่ยนคำค้นหา หรือกด \"ล้างตัวกรอง\"</p></div></div>";
        return;
    }

    list.innerHTML = categories.map(function(category, index){
        const items = data.products.filter(function(product){
            return product.category === category.id;
        });
        const alt = index % 2 === 1 ? " class=\"alt\"" : "";

        const cards = items.map(function(product, i){
            return createCard(product, i, category);
        }).join("");

        return `
    <section${alt} id="${category.id}">
        <div class="wrap prod">
            <div class="cat-head">
                <h2>${category.title}</h2>
                <p>${category.description}</p>
            </div>
        </div>
        <div class="pcar">
            <div class="pcar-track">${cards}
            </div>
            <div class="pcar-bar"></div>
        </div>
    </section>`;
    }).join("");

    watchImages(list);
    initCarousels(list, viewAbort.signal);
}

// เลื่อนไปยังสินค้าตามลิงก์ #id หลังจากสร้างรายการเสร็จ (การ์ดสินค้าจะเปิดแผงรายละเอียดให้)
function goToHash(){
    const id = decodeURIComponent(window.location.hash.slice(1));

    if(!id){
        return;
    }

    const target = document.getElementById(id);

    if(!target){
        return;
    }

    target.classList.add("is-target");

    if(target.classList.contains("pc")){
        openCard(target);
        const rect = target.getBoundingClientRect();
        window.scrollTo({
            top: window.scrollY + rect.top - Math.max(0, (window.innerHeight - rect.height) / 2)
        });
    }else{
        target.scrollIntoView();
    }
}

/* ---------- หน้ารายละเอียดสินค้า (หน้าต่างซ้อนในหน้านี้) ---------- */

let detailLastFocus = null;

function buildDetail(product, category){
    let badges = "";
    if(product.isNew){
        badges += "<span class=\"new\">New</span>";
    }
    if(product.soldOut){
        badges += "<span class=\"soldout\">สินค้าหมดสต๊อก</span>";
    }
    if(badges){
        badges = "<div class=\"pc-badges\">" + badges + "</div>";
    }

    let priceBlock = "<div class=\"price ask\">สอบถามราคา</div>";
    if(product.price){
        priceBlock = "<div class=\"price\">" + formatPrice(product.price) + " ฿" +
            (product.unit ? " <small>/ " + escapeHtml(product.unit) + "</small>" : "") + "</div>";
    }

    let sections = "";
    if(Array.isArray(product.features) && product.features.length){
        sections += "<section class=\"pm-sec\"><h3>คุณสมบัติสินค้า</h3><ul class=\"pc-list\">" +
            product.features.map(function(item){
                return "<li>" + escapeHtml(item) + "</li>";
            }).join("") + "</ul></section>";
    }
    if(product.usage){
        sections += "<section class=\"pm-sec\"><h3>วิธีใช้งาน</h3><p>" + escapeHtml(product.usage) + "</p></section>";
    }
    if(product.size){
        sections += "<section class=\"pm-sec\"><h3>ขนาดสินค้า</h3><p>" + escapeHtml(product.size) + "</p></section>";
    }

    let buttons = "";
    if(product.storeUrl){
        buttons += "<a class=\"btn\" href=\"" + escapeHtml(product.storeUrl) + "\" target=\"_blank\" rel=\"noopener\">สั่งซื้อ</a>";
        buttons += "<a class=\"btn outline\" href=\"" + LINE_URL + "\" target=\"_blank\" rel=\"noopener\">สอบถามทาง LINE</a>";
    }else{
        buttons += "<a class=\"btn\" href=\"" + LINE_URL + "\" target=\"_blank\" rel=\"noopener\">สอบถามทาง LINE</a>";
    }

    const imageSrc = getImageSrc(product);

    return `
        <div class="pm-box${product.soldOut ? " is-soldout" : ""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(product.name)}">
            <button class="pm-close" type="button" aria-label="ปิด"></button>
            <div class="pm-media">
                <img src="${imageSrc}" alt="${escapeHtml(product.name)}" draggable="false">
                ${badges}
            </div>
            <div class="pm-info">
                <span class="pc-meta">${escapeHtml(category.title)}${product.code ? " · รหัส " + escapeHtml(product.code) : ""}</span>
                <h2>${escapeHtml(product.name)}</h2>
                ${product.description ? "<p class=\"pc-desc\">" + escapeHtml(product.description) + "</p>" : ""}
                <div class="pm-buy">${priceBlock}<div class="pc-cta">${buttons}</div></div>
                ${sections}
            </div>
        </div>`;
}

function closeDetail(){
    const modal = document.getElementById("pm");
    if(!modal){
        return;
    }
    modal.remove();
    document.body.classList.remove("pm-lock");
    if(detailLastFocus){
        detailLastFocus.focus();
    }
}

function openDetail(id){
    if(!allData){
        return;
    }
    const product = allData.products.find(function(item){
        return item.id === id;
    });
    if(!product){
        return;
    }
    const category = allData.categories.find(function(item){
        return item.id === product.category;
    });

    closeDetail();
    detailLastFocus = document.activeElement;

    const modal = document.createElement("div");
    modal.className = "pm";
    modal.id = "pm";
    modal.innerHTML = buildDetail(product, category);
    document.body.appendChild(modal);
    document.body.classList.add("pm-lock");

    const img = modal.querySelector(".pm-media img");
    img.addEventListener("error", function(){
        usePlaceholder(img);
    });

    modal.addEventListener("click", function(e){
        if(e.target === modal || e.target.closest(".pm-close")){
            closeDetail();
        }
    });
    modal.querySelector(".pm-close").focus();
}

document.addEventListener("click", function(e){
    const btn = e.target.closest("[data-detail]");
    if(btn){
        openDetail(btn.getAttribute("data-detail"));
    }
});

// Esc ปิดหน้ารายละเอียดก่อน (ไม่ไปปิดการ์ดด้านหลัง)
document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && document.getElementById("pm")){
        e.stopImmediatePropagation();
        closeDetail();
    }
});

function showError(){
    const box = document.getElementById("product-list");

    if(box){
        box.innerHTML = "<div class=\"wrap\"><p class=\"sub\">ไม่สามารถโหลดข้อมูลสินค้าได้ กรุณาเปิดเว็บผ่านเซิร์ฟเวอร์ (เช่น Live Server)</p></div>";
    }
}

function syncCategoryFromHash(){
    const id = decodeURIComponent(window.location.hash.slice(1));
    const select = document.getElementById("fb-cat");

    if(!id || !allData || !select){
        return;
    }

    const isCategory = allData.categories.some(function(category){
        return category.id === id;
    });

    if(!isCategory){
        return;
    }

    filterState.category = id;
    select.value = id;
}

fetch(PRODUCTS_URL)
    .then(function(response){
        return response.json();
    })
    .then(function(json){
        allData = json;
        buildFilterBar(json);
        syncCategoryFromHash();
        applyFilters();
        goToHash();
        window.addEventListener("hashchange", function(){
            syncCategoryFromHash();
            applyFilters();
            goToHash();
        });
    })
    .catch(showError);
})();
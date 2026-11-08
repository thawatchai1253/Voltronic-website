const DATA_URL = "data/datasheets.json";
const IMAGE_FOLDER = "products_img/";
const IMAGE_TYPE = ".png";

const CAN_PLACEHOLDER = `
    <svg viewBox="0 0 60 100">
        <rect x="8" y="22" width="44" height="72" rx="8" fill="#fff"/>
        <rect x="20" y="8" width="20" height="16" rx="4" fill="#d9e3f3"/>
        <rect x="14" y="44" width="32" height="22" rx="4" fill="#0a4fd6"/>
    </svg>`;

let sheets = [];
let current = 0;

function badge(text, extra){
    return "<span class=\"ds-badge" + (extra ? " " + extra : "") + "\">" + text + "</span>";
}

function usePlaceholder(img){
    const holder = document.createElement("div");

    holder.className = "ds-ph";
    holder.innerHTML = CAN_PLACEHOLDER;
    img.replaceWith(holder);
}

function watchImage(container){
    const img = container.querySelector(".ds-media img");

    if(!img){
        return;
    }

    if(img.complete && img.naturalWidth === 0){
        usePlaceholder(img);
    }else{
        img.addEventListener("error", function(){
            usePlaceholder(img);
        });
    }
}

function renderTabs(){
    document.getElementById("ds-tabs").innerHTML = sheets.map(function(sheet, index){
        const active = index === current ? " active" : "";

        return "<button class=\"tab" + active + "\" type=\"button\" data-index=\"" + index + "\">" + sheet.name + "</button>";
    }).join("");
}

function renderProperties(sheet){
    if(!sheet.properties || sheet.properties.length === 0){
        return "";
    }

    const rows = sheet.properties.map(function(row){
        return "<tr><td>" + row.label + (row.method ? "<small>" + row.method + "</small>" : "") + "</td><td>" + row.value + "</td></tr>";
    }).join("");

    return `
                <div class="ds-block">
                    <h3>Typical Physical Properties</h3>
                    <table class="ds-props"><tbody>${rows}</tbody></table>
                </div>`;
}

function renderPerformance(sheet){
    if(!sheet.performanceLevel || sheet.performanceLevel.length === 0){
        return "";
    }

    return `
                <div class="ds-block">
                    <h3>Performance Level</h3>
                    <p class="ds-text">${sheet.performanceLevel.join(", ")}</p>
                </div>`;
}

function renderCard(){
    const sheet = sheets[current];

    const badges = [];
    if(sheet.api){
        badges.push(badge("API " + sheet.api, "dark"));
    }
    if(sheet.ilsac){
        badges.push(badge("ILSAC " + sheet.ilsac, "dark"));
    }
    if(sheet.acea){
        badges.push(badge("ACEA " + sheet.acea, "dark"));
    }
    if(sheet.ester4x){
        badges.push(badge("ESTER 4X"));
    }
    if(sheet.lspi){
        badges.push("<span class=\"ds-badge\" title=\"Low-Speed Pre-Ignition\">LSPI</span>");
    }

    const oem = sheet.oem && sheet.oem.length
        ? "<div class=\"ds-block\"><h3>การรับรองจากผู้ผลิตรถยนต์</h3><div class=\"ds-oem\">" + sheet.oem.map(function(item){
            return badge(item);
        }).join("") + "</div></div>"
        : "";

    document.getElementById("ds-card").innerHTML = `
        <div class="ds-bar">TECHNICAL BULLETIN</div>
        <div class="ds-body">
            <div class="ds-info">
                <h2 class="ds-name">${sheet.name}</h2>
                <p class="ds-type">${sheet.type}</p>
                <p class="ds-tag">${sheet.tagline}</p>
                <div class="ds-vi">
                    <span>VISCOSITY INDEX</span>
                    <b>${sheet.viscosityIndex}</b>
                </div>
                <div class="ds-badges">${badges.join("")}</div>
                <p class="ds-text">${sheet.summary}</p>
                ${oem}
                ${renderProperties(sheet)}
                ${renderPerformance(sheet)}
                <div class="ds-actions">
                    <a class="btn" href="products.html#${sheet.product}">ดูสินค้า</a>
                    <button class="btn outline" type="button" data-action="print">พิมพ์เอกสาร</button>
                </div>
            </div>
            <div class="ds-media">
                <img src="${IMAGE_FOLDER + sheet.product + IMAGE_TYPE}" alt="${sheet.name}">
            </div>
        </div>`;

    watchImage(document.getElementById("ds-card"));
}

function renderCompare(){
    const head = "<thead><tr><th>รุ่น</th><th>VI</th><th>API</th><th>ILSAC</th><th>ACEA</th><th>ESTER 4X</th><th>LSPI</th></tr></thead>";

    const rows = sheets.map(function(sheet, index){
        return "<tr data-index=\"" + index + "\"><td><button type=\"button\" class=\"ds-link\" data-index=\"" + index + "\">" + sheet.name + "</button></td>" +
            "<td>" + sheet.viscosityIndex + "</td>" +
            "<td>" + (sheet.api || "-") + "</td>" +
            "<td>" + (sheet.ilsac || "-") + "</td>" +
            "<td>" + (sheet.acea || "-") + "</td>" +
            "<td>" + (sheet.ester4x ? "&#10003;" : "-") + "</td>" +
            "<td>" + (sheet.lspi ? "&#10003;" : "-") + "</td></tr>";
    }).join("");

    document.getElementById("ds-compare").innerHTML = head + "<tbody>" + rows + "</tbody>";
}

function selectSheet(index, updateHash){
    current = (index + sheets.length) % sheets.length;
    renderTabs();
    renderCard();

    if(updateHash){
        history.replaceState(null, "", "#" + sheets[current].id);
    }
}

function applyHash(){
    const id = decodeURIComponent(window.location.hash.slice(1));
    const index = sheets.findIndex(function(sheet){
        return sheet.id === id;
    });

    if(index !== -1){
        selectSheet(index, false);
    }
}

function setup(){
    renderCompare();
    selectSheet(0, false);
    applyHash();

    document.getElementById("ds-tabs").addEventListener("click", function(event){
        const tab = event.target.closest(".tab");

        if(tab){
            selectSheet(Number(tab.dataset.index), true);
        }
    });

    document.getElementById("ds-compare").addEventListener("click", function(event){
        const link = event.target.closest(".ds-link");

        if(link){
            selectSheet(Number(link.dataset.index), true);
            document.getElementById("ds-card").scrollIntoView({ behavior: "smooth", block: "start" });
        }
    });

    document.getElementById("ds-card").addEventListener("click", function(event){
        if(event.target.closest("[data-action=\"print\"]")){
            window.print();
        }
    });

    window.addEventListener("hashchange", applyHash);
}

fetch(DATA_URL)
    .then(function(response){
        return response.json();
    })
    .then(function(json){
        sheets = json.sheets;
        setup();
    })
    .catch(function(){
        document.getElementById("ds-card").innerHTML = "<p class=\"sub\">ไม่สามารถโหลดข้อมูลได้ กรุณาเปิดเว็บผ่านเซิร์ฟเวอร์ (เช่น Live Server)</p>";
    });
// รหัสแผนที่จากลิงก์ของคุณ
const MAP_ID = "1oBIIf51S7ctYdeuvskPpe2ziK07STZo";
const GOOGLE_KML_URL = `https://www.google.com/maps/d/kml?mid=${MAP_ID}&forcekml=1`;

// ใช้ CORS Proxy เป็นตัวสำรอง (ถ้าไม่มีไฟล์ data/dealers.kml)
const PROXY_KML_URL = `https://api.allorigins.win/raw?url=${encodeURIComponent(GOOGLE_KML_URL)}`;
const LOCAL_KML_URL = "data/dealers.kml";

// พิกัดเริ่มต้นตรงตามลิงก์ของคุณ (ll=17.393978273488575,99.71247956137907&z=10)
const DEFAULT_CENTER = [17.393978, 99.712480];
const DEFAULT_ZOOM = 10;

// ไอคอนหมุด (เดิมไม่ได้ประกาศตัวแปรนี้ ทำให้หมุดไม่ขึ้น)
const CAR_PIN_SVG = `
<svg viewBox="0 0 40 49" width="40" height="49" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M20 47C20 47 3 30.5 3 18.5 3 9.4 10.6 2 20 2s17 7.4 17 16.5C37 30.5 20 47 20 47z" fill="#0a4fd6" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="18.5" r="10" fill="#fff"/>
    <path d="M15 18l1.8-4h6.4l1.8 4z" fill="#0a4fd6"/>
    <rect x="12.5" y="18" width="15" height="5" rx="1.5" fill="#0a4fd6"/>
    <circle cx="16" cy="23.5" r="1.7" fill="#0a4fd6" stroke="#fff" stroke-width=".8"/>
    <circle cx="24" cy="23.5" r="1.7" fill="#0a4fd6" stroke="#fff" stroke-width=".8"/>
</svg>`;

let map;
let clusterGroup;
let allDealers = [];
let activeProvince = "all";

function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
}

function initMap() {
    map = L.map("dealer-map", {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false
    });

    // ย้ายปุ่ม + / - ไปไว้ขวาล่าง
    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);

    clusterGroup = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 55,
        iconCreateFunction: function (cluster) {
            const count = cluster.getChildCount();
            const size = count < 10 ? 38 : count < 30 ? 44 : 50;
            return L.divIcon({
                html: `<span>${count}</span>`,
                className: "dl-cluster",
                iconSize: L.point(size, size)
            });
        }
    });

    map.addLayer(clusterGroup);
}

// แปลง HTML ในคำอธิบายหมุดเป็นข้อความธรรมดา (ถอดรหัส &nbsp; ฯลฯ ให้ด้วย)
function htmlToText(html) {
    const withBreaks = html.replace(/<br\s*\/?>/gi, " ").replace(/<\/(p|div|li)>/gi, " ");
    const doc = new DOMParser().parseFromString(withBreaks, "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

// แปลงข้อมูล XML จากไฟล์ KML ของ Google My Maps
function parseKML(xmlText) {
    const xml = new DOMParser().parseFromString(xmlText, "text/xml");

    if (xml.getElementsByTagName("parsererror").length) {
        return [];
    }

    const result = [];

    Array.from(xml.getElementsByTagName("Placemark")).forEach(function (pm) {
        // ใช้เฉพาะหมุด (Point) ข้ามเส้นและพื้นที่
        const point = pm.getElementsByTagName("Point")[0];
        if (!point) return;

        const coordText = (point.getElementsByTagName("coordinates")[0]?.textContent || "").trim();
        const parts = coordText.split(",");
        const lng = parseFloat(parts[0]);
        const lat = parseFloat(parts[1]);
        if (isNaN(lat) || isNaN(lng)) return;

        const name = (pm.getElementsByTagName("name")[0]?.textContent || "ตัวแทนจำหน่าย VOLTRONIC").trim();
        const rawDesc = pm.getElementsByTagName("description")[0]?.textContent || "";
        let address = htmlToText(rawDesc);

        // ถ้าแผนที่เก็บที่อยู่ไว้ใน ExtendedData (เช่น นำเข้าจากชีต) ให้รวมมาแสดง
        if (!address) {
            address = Array.from(pm.getElementsByTagName("Data")).map(function (d) {
                return (d.getElementsByTagName("value")[0]?.textContent || "").trim();
            }).filter(Boolean).join(" · ");
        }

        // ดึงเบอร์โทรศัพท์อัตโนมัติถ้ามีในรายละเอียด
        const phoneMatch = address.match(/0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4}/);
        const phone = phoneMatch ? phoneMatch[0] : "";

        // ใช้ชื่อเลเยอร์/โฟลเดอร์ใน My Maps เป็นหมวดสำหรับตัวกรอง
        const parent = pm.parentElement;
        const folderName = parent && parent.tagName === "Folder"
            ? (parent.getElementsByTagName("name")[0]?.textContent || "").trim()
            : "";

        result.push({
            id: "dl-" + (result.length + 1),
            name: name,
            address: address || "ตัวแทนจำหน่ายอย่างเป็นทางการของ VOLTRONIC THAILAND",
            province: folderName || "ทั่วไป",
            phone: phone,
            lat: lat,
            lng: lng
        });
    });

    return result;
}

function createPinIcon() {
    return L.divIcon({
        html: CAR_PIN_SVG,
        className: "dl-pin-icon",
        iconSize: [40, 49],
        iconAnchor: [20, 47],
        popupAnchor: [0, -44]
    });
}

function renderDealers(items, fitBounds) {
    clusterGroup.clearLayers();
    const listEl = document.getElementById("dl-dealer-list");
    const pinIcon = createPinIcon();

    document.getElementById("dl-total-badge").textContent = items.length;
    document.getElementById("dl-result-count").textContent = `พบ ${items.length} แห่ง`;

    const markers = [];

    listEl.innerHTML = items.map(function (d) {
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}`;
        const phoneBtn = d.phone
            ? `<a href="tel:${d.phone.replace(/[^0-9]/g, "")}">โทร ${esc(d.phone)}</a>`
            : "";

        const marker = L.marker([d.lat, d.lng], { icon: pinIcon });
        marker.bindPopup(`
            <div class="dl-popup">
                <h3>${esc(d.name)}</h3>
                <p>${esc(d.address)}</p>
                <div class="dl-popup-btns">
                    ${phoneBtn}
                    <a href="${mapsUrl}" target="_blank" rel="noopener">นำทาง Google Maps</a>
                </div>
            </div>
        `);

        marker.dealerId = d.id;
        markers.push(marker);

        return `
            <article class="dl-item" data-lat="${d.lat}" data-lng="${d.lng}">
                <h3>${esc(d.name)}</h3>
                <p>${esc(d.address)}</p>
                <div class="dl-item-actions">
                    ${phoneBtn}
                    <a class="dl-dir" href="${mapsUrl}" target="_blank" rel="noopener">นำทาง &rarr;</a>
                </div>
            </article>
        `;
    }).join("");

    clusterGroup.addLayers(markers);

    if (fitBounds && markers.length > 0) {
        map.fitBounds(clusterGroup.getBounds(), { padding: [60, 60], maxZoom: 14 });
    }
}

function filterDealers(fitBounds = true) {
    const query = document.getElementById("dl-search-input").value.trim().toLowerCase();

    const filtered = allDealers.filter(function (d) {
        const matchProv = activeProvince === "all" || d.province === activeProvince;
        const matchQuery = !query ||
            d.name.toLowerCase().includes(query) ||
            d.address.toLowerCase().includes(query) ||
            d.province.toLowerCase().includes(query);
        return matchProv && matchQuery;
    });

    renderDealers(filtered, fitBounds);
}

function renderProvinceChips() {
    const provinces = Array.from(new Set(allDealers.map(d => d.province))).filter(Boolean);
    const container = document.getElementById("dl-province-list");

    const allChip = `<button type="button" class="dl-prov-chip ${activeProvince === "all" ? "active" : ""}" data-prov="all">ทั้งหมด (${allDealers.length})</button>`;
    const chips = provinces.map(function (prov) {
        const active = prov === activeProvince ? "active" : "";
        const count = allDealers.filter(d => d.province === prov).length;
        return `<button type="button" class="dl-prov-chip ${active}" data-prov="${esc(prov)}">${esc(prov)} (${count})</button>`;
    }).join("");

    container.innerHTML = allChip + chips;
}

async function fetchKml(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) return [];
        return parseKML(await res.text());
    } catch (e) {
        return [];
    }
}

async function loadDealerData() {
    // 1. ไฟล์ data/dealers.kml ในโปรเจกต์ (แนะนำ: ตรงกับแผนที่ที่ export มาเป๊ะ และโหลดเสถียร)
    allDealers = await fetchKml(LOCAL_KML_URL);

    // 2. ถ้าไม่มีไฟล์ ลองดึงจาก Google My Maps ผ่าน Proxy (แผนที่ต้องแชร์แบบ "ทุกคนที่มีลิงก์")
    if (allDealers.length === 0) {
        allDealers = await fetchKml(PROXY_KML_URL);
    }

    if (allDealers.length === 0) {
        console.warn("ไม่พบข้อมูลหมุด: วางไฟล์ KML ไว้ที่ data/dealers.kml หรือเปิดแชร์แผนที่แบบสาธารณะ");
        document.getElementById("dl-result-count").textContent =
            "โหลดข้อมูลตัวแทนจำหน่ายไม่สำเร็จ (ตรวจสอบไฟล์ data/dealers.kml)";
    }

    renderProvinceChips();
    renderDealers(allDealers, true);
}

// ผูกเหตุการณ์ปุ่มและการค้นหา
document.addEventListener("DOMContentLoaded", function () {
    initMap();
    loadDealerData();

    document.getElementById("dl-search-form").addEventListener("submit", function (e) {
        e.preventDefault();
        filterDealers(true);
    });

    document.getElementById("dl-search-input").addEventListener("input", function () {
        filterDealers(false);
    });

    const filterBtn = document.getElementById("dl-filter-btn");
    const filterPanel = document.getElementById("dl-filter-panel");

    filterBtn.addEventListener("click", function () {
        const isHidden = filterPanel.hasAttribute("hidden");
        if (isHidden) {
            filterPanel.removeAttribute("hidden");
            filterBtn.setAttribute("aria-expanded", "true");
        } else {
            filterPanel.setAttribute("hidden", "");
            filterBtn.setAttribute("aria-expanded", "false");
        }
    });

    document.getElementById("dl-province-list").addEventListener("click", function (e) {
        const btn = e.target.closest(".dl-prov-chip");
        if (!btn) return;
        activeProvince = btn.dataset.prov;
        renderProvinceChips();
        filterDealers(true);
    });

    document.getElementById("dl-filter-clear").addEventListener("click", function () {
        activeProvince = "all";
        document.getElementById("dl-search-input").value = "";
        renderProvinceChips();
        filterDealers(true);
    });

    document.getElementById("dl-reset-view").addEventListener("click", function () {
        activeProvince = "all";
        document.getElementById("dl-search-input").value = "";
        renderProvinceChips();
        filterDealers(true);
    });

    // เปิด/ปิด Drawer รายชื่อร้านค้ามุมขวาล่าง
    const drawer = document.getElementById("dl-drawer");
    document.getElementById("dl-list-toggle").addEventListener("click", function () {
        drawer.classList.toggle("is-open");
    });

    document.getElementById("dl-drawer-close").addEventListener("click", function () {
        drawer.classList.remove("is-open");
    });

    // คลิกชื่อร้านในรายการเพื่อซูมไปยังหมุดบนแผนที่
    document.getElementById("dl-dealer-list").addEventListener("click", function (e) {
        if (e.target.tagName === "A") return;
        const item = e.target.closest(".dl-item");
        if (!item) return;
        const lat = parseFloat(item.dataset.lat);
        const lng = parseFloat(item.dataset.lng);
        map.flyTo([lat, lng], 15, { duration: 0.8 });
        if (window.innerWidth <= 760) {
            drawer.classList.remove("is-open");
        }
    });
});
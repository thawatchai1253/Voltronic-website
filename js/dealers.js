const LOCAL_KML_URL = "data/dealers.kml";

let allDealers = [];
let activeFolder = "all";
let selectedId = "";

function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
}

function tidy(text) {
    return String(text || "").replace(/\s+/g, " ").trim();
}

function htmlToText(html) {
    const withBreaks = String(html).replace(/<br\s*\/?>/gi, " ").replace(/<\/(p|div|li)>/gi, " ");
    const doc = new DOMParser().parseFromString(withBreaks, "text/html");
    return tidy(doc.body.textContent || "");
}

function parseKML(xmlText) {
    const xml = new DOMParser().parseFromString(xmlText, "text/xml");
    if (xml.getElementsByTagName("parsererror").length) return [];

    const result = [];
    Array.from(xml.getElementsByTagName("Placemark")).forEach(function (pm) {
        const point = pm.getElementsByTagName("Point")[0];
        if (!point) return;

        const coordText = (point.getElementsByTagName("coordinates")[0]?.textContent || "").trim();
        const parts = coordText.split(",");
        const lng = parseFloat(parts[0]);
        const lat = parseFloat(parts[1]);
        if (isNaN(lat) || isNaN(lng)) return;

        const parent = pm.parentElement;
        const folder = parent && parent.tagName === "Folder"
            ? tidy(parent.getElementsByTagName("name")[0]?.textContent || "")
            : "";
        const code = htmlToText(pm.getElementsByTagName("description")[0]?.textContent || "");

        result.push({
            id: "dl-" + (result.length + 1),
            name: tidy(pm.getElementsByTagName("name")[0]?.textContent || "ตัวแทนจำหน่าย VOLTRONIC"),
            folder: folder || "ทั่วไป",
            code: code,
            lat: lat,
            lng: lng
        });
    });
    return result;
}

function foldersInOrder() {
    const seen = [];
    allDealers.forEach(function (d) {
        if (seen.indexOf(d.folder) === -1) seen.push(d.folder);
    });
    return seen;
}

const NEAR_KM = 10;

function isNear(d) {
    return !!userHere && distanceKm(userHere, d) <= NEAR_KM;
}

function filteredDealers() {
    const query = document.getElementById("dl-search-input").value.trim().toLowerCase();
    return allDealers.filter(function (d) {
        let matchFolder = activeFolder === "all" || d.folder === activeFolder;
        if (activeFolder === "near") matchFolder = isNear(d);
        const blob = (d.name + " " + d.folder + " " + d.code).toLowerCase();
        return matchFolder && (!query || blob.includes(query));
    });
}

const CAR_PIN_SVG = `
<svg viewBox="0 0 40 49" width="40" height="49" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M20 47C20 47 3 30.5 3 18.5 3 9.4 10.6 2 20 2s17 7.4 17 16.5C37 30.5 20 47 20 47z" fill="#1c1c1e" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="18.5" r="10" fill="#fff"/>
    <path d="M15 18l1.8-4h6.4l1.8 4z" fill="#1c1c1e"/>
    <rect x="12.5" y="18" width="15" height="5" rx="1.5" fill="#1c1c1e"/>
    <circle cx="16" cy="23.5" r="1.7" fill="#1c1c1e" stroke="#fff" stroke-width=".8"/>
    <circle cx="24" cy="23.5" r="1.7" fill="#1c1c1e" stroke="#fff" stroke-width=".8"/>
</svg>`;

let map;
let markerLayer;
let markerById = {};
let userHere = null;
let userMarker = null;
let userCircle = null;
let nearCircle = null;

function metaText(d) {
    return d.folder;
}

function renderChips() {
    const box = document.getElementById("dl-province-list");
    const folders = foldersInOrder();
    const all = `<button type="button" class="finder-chip${activeFolder === "all" ? " active" : ""}" data-folder="all" aria-pressed="${activeFolder === "all"}">ทั้งหมด (${allDealers.length})</button>`;
    const nearCount = userHere ? allDealers.filter(isNear).length : null;
    const nearLabel = nearCount === null ? "ใกล้ฉัน" : "ใกล้ฉัน (" + nearCount + ")";
    const near = `<button type="button" class="finder-chip${activeFolder === "near" ? " active" : ""}" data-folder="near" aria-pressed="${activeFolder === "near"}">${nearLabel}</button>`;
    const rest = folders.map(function (folder) {
        const count = allDealers.filter(function (d) { return d.folder === folder; }).length;
        const on = folder === activeFolder;
        return `<button type="button" class="finder-chip${on ? " active" : ""}" data-folder="${esc(folder)}" aria-pressed="${on}">${esc(folder)} (${count})</button>`;
    }).join("");
    box.innerHTML = all + near + rest;
}

function initMap() {
    map = L.map("dealer-map", {
        center: [13.4, 100.6],
        zoom: 6,
        zoomControl: false,
        scrollWheelZoom: false,
        touchZoom: true,
        tap: true
    });
    L.control.zoom({ position: "topright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19
    }).addTo(map);
    markerLayer = L.layerGroup().addTo(map);
    bindMapGestures();
}

function bindMapGestures() {
    const el = map.getContainer();
    const phoneQuery = window.matchMedia("(hover: none) and (pointer: coarse)");
    let hintTimer = 0;

    function showHint(text) {
        let hint = el.querySelector(".finder-gesture");
        if (!hint) {
            hint = document.createElement("div");
            hint.className = "finder-gesture";
            el.appendChild(hint);
        }
        hint.textContent = text;
        hint.classList.add("is-on");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(function () {
            hint.classList.remove("is-on");
        }, 1200);
    }

    function touchOnly() {
        return phoneQuery.matches || window.innerWidth <= 800;
    }

    function applyPhoneDrag() {
        const phone = touchOnly();
        if (phone) map.dragging.disable();
        else map.dragging.enable();
        map.touchZoom.enable();
        el.classList.toggle("finder-map-scroll", phone);
    }
    applyPhoneDrag();
    phoneQuery.addEventListener("change", applyPhoneDrag);
    window.addEventListener("resize", applyPhoneDrag);

    let wheelDelta = 0;
    let wheelTimer = 0;
    window.addEventListener("wheel", function (e) {
        if (!el.contains(e.target)) return;
        if (!e.ctrlKey) {
            if (!touchOnly()) showHint("ใช้ Ctrl + ลูกกลิ้งเมาส์ เพื่อซูม");
            return;
        }
        e.preventDefault();
        let dy = e.deltaY;
        if (e.deltaMode === 1) dy *= 40;
        else if (e.deltaMode === 2) dy *= 800;
        wheelDelta += dy;
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(function () {
            wheelDelta = 0;
        }, 180);
        if (Math.abs(wheelDelta) < 40) return;
        const step = wheelDelta < 0 ? 1 : -1;
        wheelDelta = 0;
        const rect = el.getBoundingClientRect();
        const at = map.containerPointToLatLng([e.clientX - rect.left, e.clientY - rect.top]);
        const current = map.getZoom();
        const target = step > 0 ? Math.floor(current) + 1 : Math.ceil(current) - 1;
        const next = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), target));
        if (next === current) return;
        map.stop();
        map.setZoomAround(at, next);
    }, { passive: false, capture: true });
}

function pinIcon() {
    const scale = window.innerWidth <= 800 ? 0.62 : 1;
    const w = Math.round(40 * scale);
    const h = Math.round(49 * scale);
    return L.divIcon({
        html: CAR_PIN_SVG,
        className: "dl-pin-icon",
        iconSize: [w, h],
        iconAnchor: [Math.round(w / 2), h - 2],
        popupAnchor: [0, -(h - 8)]
    });
}

function distanceKm(from, to) {
    const rad = Math.PI / 180;
    const dLat = (to.lat - from.lat) * rad;
    const dLng = (to.lng - from.lng) * rad;
    const lat1 = from.lat * rad;
    const lat2 = to.lat * rad;
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
        + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function formatDistance(km) {
    if (km < 1) return Math.max(1, Math.round(km * 1000)) + " ม.";
    if (km < 10) return km.toFixed(1) + " กม.";
    return Math.round(km) + " กม.";
}

function rowMeta(d) {
    const place = metaText(d);
    if (!userHere) return place;
    return place + " · " + formatDistance(distanceKm(userHere, d));
}

function orderedDealers() {
    const items = filteredDealers();
    if (!userHere) return items;
    return items.slice().sort(function (a, b) {
        return distanceKm(userHere, a) - distanceKm(userHere, b);
    });
}

const ME_PIN_SVG = `
<svg viewBox="0 0 40 49" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M20 47C20 47 3 30.5 3 18.5 3 9.4 10.6 2 20 2s17 7.4 17 16.5C37 30.5 20 47 20 47z" fill="#2457d6" stroke="#fff" stroke-width="2"/>
    <circle cx="20" cy="18.5" r="6.5" fill="#fff"/>
</svg>`;

function userIcon() {
    const scale = window.innerWidth <= 800 ? 0.72 : 1;
    const w = Math.round(40 * scale);
    const h = Math.round(49 * scale);
    return L.divIcon({
        html: ME_PIN_SVG.replace("<svg ", '<svg width="' + w + '" height="' + h + '" '),
        className: "dl-me-icon",
        iconSize: [w, h],
        iconAnchor: [Math.round(w / 2), h - 2],
        popupAnchor: [0, -(h - 8)]
    });
}

function raiseUserPin() {
    if (!userMarker) return;
    userMarker.setZIndexOffset(4000);
    userMarker.bringToFront();
}

function placeUser(lat, lng, accuracy, quiet) {
    const first = !userHere;
    userHere = { lat: lat, lng: lng };
    const here = [lat, lng];
    const radius = Math.max(20, Math.min(accuracy || 40, 250));
    if (!userMarker) {
        map.invalidateSize();
        userMarker = L.marker(here, {
            icon: userIcon(),
            zIndexOffset: 4000,
            title: "คุณอยู่ที่นี่"
        }).addTo(map);
        userMarker.bindPopup("<strong>คุณอยู่ที่นี่</strong>");
        userCircle = L.circle(here, {
            radius: radius,
            color: "#2457d6",
            weight: 1,
            fillColor: "#2457d6",
            fillOpacity: 0.15
        }).addTo(map);
    } else {
        userMarker.setLatLng(here);
        userCircle.setLatLng(here);
        userCircle.setRadius(radius);
    }
    if (quiet && !first) {
        syncNearCircle();
        raiseUserPin();
        return;
    }
    renderChips();
    showFiltered(false);
    if (first && !map.getBounds().contains(here)) {
        const bounds = map.getBounds();
        bounds.extend(here);
        map.fitBounds(bounds.pad(0.25), { padding: [20, 20], maxZoom: 14, animate: false });
    }
    raiseUserPin();
}

function focusNearMe() {
    if (!userHere) return;
    const nearest = orderedDealers()[0];
    if (!nearest) {
        map.setView([userHere.lat, userHere.lng], 14, { animate: true });
        return;
    }
    const bounds = L.latLngBounds(
        [[userHere.lat, userHere.lng], [nearest.lat, nearest.lng]]
    );
    map.fitBounds(bounds.pad(0.7), { maxZoom: 15, padding: [28, 28] });
    userMarker.openPopup();
}

function syncNearCircle() {
    if (activeFolder === "near" && userHere) {
        const here = [userHere.lat, userHere.lng];
        if (!nearCircle) {
            nearCircle = L.circle(here, {
                radius: NEAR_KM * 1000,
                color: "#2457d6",
                weight: 1,
                dashArray: "6 6",
                fillColor: "#2457d6",
                fillOpacity: 0.06,
                interactive: false
            }).addTo(map);
        } else {
            nearCircle.setLatLng(here);
        }
        return;
    }
    if (nearCircle) {
        map.removeLayer(nearCircle);
        nearCircle = null;
    }
}

let locateWatchId = 0;

function requestLocation(focus, done) {
    const btn = document.getElementById("dl-locate");
    const count = document.getElementById("dl-result-count");
    if (!navigator.geolocation || !window.isSecureContext) {
        if (focus) count.textContent = "โทรศัพท์จะบอกตำแหน่งได้เมื่อเปิดเว็บผ่านลิงก์ https";
        return;
    }

    let finished = false;

    function succeed(pos) {
        const first = !userHere;
        btn.disabled = false;
        btn.textContent = "ตำแหน่งฉัน";
        placeUser(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, !first);
        if (finished || !first) return;
        finished = true;
        if (typeof done === "function") done();
        else if (focus) focusNearMe();
    }

    function giveUp() {
        btn.disabled = false;
        btn.textContent = "ตำแหน่งฉัน";
        if (focus && !userHere) {
            count.textContent = "ไม่ได้รับตำแหน่งจากเครื่อง อนุญาตการใช้ตำแหน่งแล้วกดตำแหน่งฉันอีกครั้ง";
        }
    }

    btn.disabled = true;
    btn.textContent = "กำลังหา...";

    const fine = { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 };
    const coarse = { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 };

    navigator.geolocation.getCurrentPosition(succeed, function (err) {
        if (err && err.code === 1) {
            giveUp();
            return;
        }
        navigator.geolocation.getCurrentPosition(succeed, giveUp, coarse);
    }, fine);

    if (!locateWatchId) {
        locateWatchId = navigator.geolocation.watchPosition(succeed, function () {}, coarse);
    }
}

function popupHtml(d) {
    const mapsUrl = "https://www.google.com/maps/dir/?api=1&destination=" + d.lat + "," + d.lng;
    return `
        <div class="dl-popup">
            <strong>${esc(d.name)}</strong>
            <span>${esc(rowMeta(d))}</span>
            <a href="${mapsUrl}" target="_blank" rel="noopener">เปิดใน Google Maps</a>
        </div>
    `;
}

function renderList(items) {
    const list = document.getElementById("dl-dealer-list");
    const total = allDealers.length;
    let summary = total
        ? "แสดง " + items.length + " จาก " + total + " จุด"
        : "โหลดข้อมูลตัวแทนจำหน่ายไม่สำเร็จ";
    if (activeFolder === "near" && userHere) {
        summary += " · ในรัศมี 10 กม.";
    } else if (userHere && items.length) {
        summary += " · ใกล้สุด " + formatDistance(distanceKm(userHere, items[0]));
    }
    document.getElementById("dl-result-count").textContent = summary;

    if (!items.length) {
        const empty = activeFolder === "near"
            ? (userHere ? "ไม่พบตัวแทนจำหน่ายในรัศมี 10 กิโลเมตร" : "กำลังหาตำแหน่งเพื่อแสดงร้านในรัศมี 10 กิโลเมตร")
            : "ไม่พบร้านที่ตรงกับคำค้น";
        list.innerHTML = '<p class="finder-empty">' + empty + '</p>';
        return;
    }

    list.innerHTML = items.map(function (d) {
        const on = d.id === selectedId ? " is-on" : "";
        return `
            <button type="button" class="finder-row${on}" data-id="${d.id}" role="listitem" title="${esc(d.name)}">
                <span class="finder-name">${esc(d.name)}</span>
                <span class="finder-meta">${esc(rowMeta(d))}</span>
            </button>
        `;
    }).join("");

    if (selectedId) {
        const row = list.querySelector('[data-id="' + selectedId + '"]');
        if (row) row.scrollIntoView({ block: "nearest" });
    }
}

function syncMarkers(items, fit) {
    markerLayer.clearLayers();
    markerById = {};
    const icon = pinIcon();
    items.forEach(function (d) {
        const marker = L.marker([d.lat, d.lng], { icon: icon });
        marker.bindPopup(popupHtml(d));
        marker.on("click", function () {
            selectedId = d.id;
            renderList(orderedDealers());
        });
        markerById[d.id] = marker;
        markerLayer.addLayer(marker);
    });
    map.invalidateSize();
    syncNearCircle();
    raiseUserPin();
    if (fit && activeFolder === "near" && userHere) {
        const latPad = NEAR_KM / 111;
        const lngPad = NEAR_KM / (111 * Math.cos(userHere.lat * Math.PI / 180));
        map.fitBounds([
            [userHere.lat - latPad, userHere.lng - lngPad],
            [userHere.lat + latPad, userHere.lng + lngPad]
        ], { padding: [24, 24], maxZoom: 13 });
    } else if (fit && items.length) {
        const bounds = L.latLngBounds(items.map(function (d) { return [d.lat, d.lng]; }));
        if (userHere) bounds.extend([userHere.lat, userHere.lng]);
        const pad = window.innerWidth <= 800 ? 16 : 36;
        map.fitBounds(bounds, { padding: [pad, pad], maxZoom: 12 });
    }
}

function showFiltered(fit) {
    if (fit) selectedId = "";
    const items = orderedDealers();
    if (selectedId && !items.some(function (d) { return d.id === selectedId; })) selectedId = "";
    renderList(items);
    syncMarkers(items, fit);
}

function selectDealer(id) {
    const dealer = allDealers.find(function (d) { return d.id === id; });
    const marker = markerById[id];
    if (!dealer || !marker) return;
    selectedId = id;
    renderList(orderedDealers());
    map.setView([dealer.lat, dealer.lng], Math.max(map.getZoom(), 14), { animate: true });
    marker.openPopup();
}

async function loadDealerData() {
    try {
        const res = await fetch(LOCAL_KML_URL);
        if (res.ok) allDealers = parseKML(await res.text());
    } catch (e) {
        allDealers = [];
    }
    renderChips();
    showFiltered(true);
}

document.addEventListener("DOMContentLoaded", function () {
    initMap();
    loadDealerData();
    let compactMap = window.innerWidth <= 800;
    window.addEventListener("resize", function () {
        map.invalidateSize();
        const next = window.innerWidth <= 800;
        if (next !== compactMap) {
            compactMap = next;
            if (userMarker) userMarker.setIcon(userIcon());
            showFiltered(false);
        }
    });

    document.getElementById("dl-search-form").addEventListener("submit", function (e) {
        e.preventDefault();
        showFiltered(true);
    });

    document.getElementById("dl-search-input").addEventListener("input", function () {
        showFiltered(true);
    });

    document.getElementById("dl-province-list").addEventListener("click", function (e) {
        const btn = e.target.closest(".finder-chip");
        if (!btn) return;
        activeFolder = btn.dataset.folder;
        renderChips();
        if (activeFolder === "near" && !userHere) {
            showFiltered(false);
            requestLocation(false, function () {
                showFiltered(true);
            });
            return;
        }
        showFiltered(true);
    });

    document.getElementById("dl-dealer-list").addEventListener("click", function (e) {
        const row = e.target.closest(".finder-row");
        if (!row) return;
        selectDealer(row.dataset.id);
    });

    document.getElementById("dl-fit").addEventListener("click", function () {
        selectedId = "";
        showFiltered(true);
    });

    document.getElementById("dl-locate").addEventListener("click", function () {
        if (userHere) focusNearMe();
        else requestLocation(true);
    });
    requestLocation(false);
});

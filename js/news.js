import { articleButtons, buttonGroup } from "./news-buttons.js";
const banner = document.querySelector("#news .banner");
const content = document.querySelector("#news-content");
const status = document.querySelector("#news-status");
const articleId = new URLSearchParams(location.search).get("id");
const detail = item => "/news?id=" + encodeURIComponent(item.id);
function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
}
function cover(item) {
    const img = el("img");
    img.src = item.cover;
    img.alt = "";
    img.loading = "lazy";
    return img;
}
function renderCatalog(rows) {
    content.replaceChildren();
    status.textContent = "";
    if (articleId) {
        document.querySelector("#news-back").hidden = false;
        const item = rows.find(row => row.id === articleId);
        document.querySelector("#news-title").textContent = item?.title || "ไม่พบข่าวนี้";
        if (!item) return;
        document.title = item.title + " | VOLTRONIC Thailand";
        content.className = "news-article";
        content.append(el("p",item.summary,"news-lead"),cover(item),el("p",item.body,"news-prose"));
        content.append(buttonGroup(articleButtons(item)));
        return;
    }
    content.className = "news-grid";
    for (const item of rows) {
        const card = el("article", "", "news-card");
        const copy = el("div");
        if (item.published_at) copy.append(el("small",new Date(item.published_at).toLocaleDateString("th-TH",{dateStyle:"long",timeZone:"Asia/Bangkok"})));
        copy.append(el("h2",item.title),el("p",item.summary));
        const story = el("a","","news-story");
        story.href = detail(item);
        story.append(cover(item),copy);
        card.append(story,buttonGroup(articleButtons(item)));
        content.append(card);
    }
    if (!rows.length) status.textContent = "ยังไม่มีข่าวที่เผยแพร่";
}
function renderBanner(rows) {
    const slides = banner.querySelector(".slides"), bgs = banner.querySelector(".slide-bgs"), dots = banner.querySelector(".dots");
    slides.replaceChildren(); bgs.replaceChildren(); dots.replaceChildren();
    rows.forEach((item,index) => {
        const slide = el("div","","slide"), copy = el("div","","slide-text");
        const buttons = articleButtons(item);
        copy.append(el("h2",item.title),el("p",item.summary));
        if (item.body) copy.append(el("p",item.body,"slide-body"));
        if (buttons.length) copy.append(buttonGroup(buttons));
        slide.append(el("div","","slide-img"),copy);
        const bg = el("div","","slide-bg");
        bg.style.backgroundImage = 'url("' + item.cover + '")';
        const dot = el("button","","dot");
        dot.type = "button";
        dot.setAttribute("aria-label","สไลด์ที่ " + (index + 1));
        slides.append(slide); bgs.append(bg); dots.append(dot);
    });
    banner.hidden = !rows.length;
    banner.dispatchEvent(new Event("newschange"));
}
let previous;
let loading = false;
async function refresh() {
    if (document.hidden || loading) return;
    loading = true;
    try {
        const response = await fetch("/api/news",{cache:"no-store"});
        if (!response.ok) throw Error();
        let rows = await response.json();
        if (banner) {
            const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Bangkok"}).format(new Date());
            rows = rows.filter(item => item.featured && (!item.ends || item.ends >= today));
        }
        const signature = JSON.stringify(rows.map(item => [item.id,item.version]));
        if (signature === previous) { if (status && rows.length) status.textContent = ""; return; }
        if (banner) renderBanner(rows);
        else renderCatalog(rows);
        previous = signature;
    } catch {
        if (status) status.textContent = "โหลดข่าวไม่สำเร็จ กำลังลองเชื่อมต่ออีกครั้ง";
    } finally { loading = false; }
}
refresh();
setInterval(refresh,15000);
document.addEventListener("visibilitychange",refresh);

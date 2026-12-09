const legacy = {
    "dealer-network": [{label:"สมัครผ่าน LINE", href:"https://lin.ee/T39cwXg"}],
    "synthetic-oil": [{label:"ดูสินค้า", href:"/products"}],
    "engine-oil-series": [{label:"ดูสินค้า", href:"/products"}]
};
export function articleButtons(item) {
    return item.buttons ?? legacy[item.id] ?? [];
}
export function validNewsLink(value) {
    if (!value || value.length > 2048 || /[\s\\]/u.test(value)) return false;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
        const url = new URL(value);
        return /^https?:\/\//i.test(value) && !url.username && !url.password;
    } catch { return false; }
}
export function buttonGroup(buttons) {
    const group = document.createElement("div");
    group.className = "news-actions";
    for (const {label, href} of buttons) {
        if (!label || !validNewsLink(href)) continue;
        const link = document.createElement("a");
        link.className = "btn";
        link.textContent = label;
        link.href = href;
        group.append(link);
    }
    return group;
}

import { articleButtons, buttonGroup, validNewsLink } from "./news-buttons.js";

function addButton(entry = {label:"",href:""}) {
    const row = document.createElement("div");
    row.className = "button-row";
    for (const [key, caption] of [["label","ชื่อปุ่ม"],["href","ลิงก์ปุ่ม"]]) {
        const label = document.createElement("label");
        label.textContent = caption;
        const input = document.createElement("input");
        input.required = true;
        input.dataset.field = key;
        input.maxLength = key === "label" ? 80 : 2048;
        if (key === "href") input.placeholder = "https://… หรือ /products";
        input.value = entry[key];
        label.append(input);
        row.append(label);
    }
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "ลบปุ่ม";
    remove.onclick = () => { row.remove(); $("add-button").disabled = false; };
    row.append(remove);
    $("button-rows").append(row);
    $("add-button").disabled = $("button-rows").childElementCount >= 12;
    return row;
}
function readButtons() {
    return Array.from($("button-rows").children, row => {
        const name = row.querySelector('[data-field="label"]');
        const link = row.querySelector('[data-field="href"]');
        const href = link.value.trim(), label = name.value.trim();
        if (!label || !validNewsLink(href)) {
            const invalid = label ? link : name;
            invalid.setCustomValidity(label ? "กรุณาใช้ https://, http:// หรือเส้นทางที่ขึ้นต้นด้วย /" : "กรุณาใส่ชื่อปุ่ม");
            invalid.reportValidity();
            invalid.setCustomValidity("");
            throw Error("กรุณาตรวจชื่อปุ่มและลิงก์");
        }
        return {label,href};
    });
}
const $ = id => document.getElementById(id);
const form = $("editor"), msg = $("message");
let token = "", items = [], editing = null, photoUrl = "", serial = 0;
const thumbs = new Set();
$("add-button").onclick = () => addButton().querySelector("input").focus();
async function request(path, options = {}) {
    const res = await fetch(path,{...options,cache:"no-store",headers:{Authorization:"Bearer " + token}});
    if (!res.ok) {
        const result = await res.json().catch(() => ({}));
        throw Error(result.error || "เชื่อมต่อไม่สำเร็จ");
    }
    return res;
}
function setCover(src = "") {
    if (photoUrl.startsWith("blob:")) URL.revokeObjectURL(photoUrl);
    photoUrl = src;
    $("cover").hidden = !src;
    if (src) $("cover").src = src;
    else $("cover").removeAttribute("src");
}
async function select(item) {
    const ticket = ++serial;
    editing = item;
    form.reset(); setCover();
    $("button-rows").replaceChildren();
    $("add-button").disabled = false;
    if (item) articleButtons(item).forEach(addButton);
    $("editor-title").textContent = item ? "แก้ไขข่าว" : "สร้างข่าว";
    form.querySelector('[value="draft"]').textContent = item?.status === "published" ? "ถอนข่าวเป็นฉบับร่าง" : "บันทึกฉบับร่าง";
    if (!item) { syncSlide(); return; }
    for (const key of ["title","summary","body","ends"]) form.elements[key].value = item[key];
    form.elements.featured.checked = !!item?.featured;
    syncSlide();
    if (!item.uploaded) return setCover(item.cover);
    try {
        const blob = await (await request(item.cover)).blob();
        if (ticket === serial) setCover(URL.createObjectURL(blob));
    } catch (e) { msg.textContent = e.message; }
}
async function list() {
    items = await (await request("/api/admin/news")).json();
    thumbs.forEach(url => URL.revokeObjectURL(url));
    thumbs.clear();
    const box = $("items");
    box.replaceChildren();
    for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "news-pick";
        btn.title = item.title;
        btn.setAttribute("aria-label", (item.status === "published" ? "เผยแพร่แล้ว " : "ฉบับร่าง ") + item.title);
        const img = document.createElement("img");
        img.alt = "";
        const state = document.createElement("span");
        state.textContent = item.status === "published" ? "เผยแพร่แล้ว" : "ฉบับร่าง";
        btn.append(img, state);
        btn.onclick = () => select(item);
        box.append(btn);
        const show = src => { img.src = src; };
        if (!item.uploaded) show(item.cover);
        else request(item.cover).then(res => res.blob()).then(blob => {
            const src = URL.createObjectURL(blob);
            thumbs.add(src);
            show(src);
        }).catch(() => {});
    }
}
$("login").onsubmit = async event => {
    event.preventDefault();
    token = $("token").value.trim();
    try {
        await list(); $("token").value = ""; $("login").hidden = true; $("workspace").hidden = false; msg.textContent = "";
    } catch(e) { msg.textContent = e.message; }
};
function syncSlide() {
    $("slide-until").hidden = !form.elements.featured.checked;
}
form.elements.featured.addEventListener("change", syncSlide);
syncSlide();
$("logout").onclick = () => location.reload();
$("new").onclick = () => select(null);
form.elements.image.onchange = () => {
    if (!form.elements.image.files[0]) return;
    ++serial;
    setCover(URL.createObjectURL(form.elements.image.files[0]));
};
$("preview").onclick = () => {
    const dialog = $("dialog");
    dialog.querySelector("h2").textContent = form.elements.title.value;
    dialog.querySelector("p").textContent = form.elements.summary.value;
    dialog.querySelector("div").textContent = form.elements.body.value;
    const img = dialog.querySelector("img");
    img.hidden = !photoUrl;
    if (photoUrl) img.src = photoUrl;
    try { $("preview-buttons").replaceChildren(buttonGroup(readButtons())); }
    catch { return; }
    dialog.showModal();
};
$("close").onclick = () => $("dialog").close();
async function compress(file) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1,Math.round(bitmap.width*scale));
    canvas.height = Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
    bitmap.close();
    for (const quality of [.83,.65,.45]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve,"image/webp",quality));
        if (blob?.type === "image/webp" && blob.size <= 700000) return blob;
    }
    throw Error("แปลงรูปไม่ได้ กรุณาเลือกรูปที่เล็กลง");
}
let saving = false;
form.onsubmit = async event => {
    event.preventDefault();
    if (saving) return;
    const action = event.submitter?.value || "draft";
    if (editing?.status === "published" && action === "draft" && !confirm("ถอนข่าวนี้จากหน้าเว็บและเก็บเป็นฉบับร่าง?")) return;
    let buttons;
    try { buttons = readButtons(); } catch { return; }
    saving = true; $("workspace").inert = true;
    try {
        const data = new FormData(form);
        data.delete("image");
        data.set("buttons",JSON.stringify(buttons));
        data.set("status",action);
        if (editing) { data.set("id",editing.id); data.set("version",editing.version); }
        const file = form.elements.image.files[0];
        if (!editing && !file) throw Error("กรุณาเลือกรูปปก");
        msg.textContent = "กำลังบันทึก…";
        if (file) data.set("photo",await compress(file),"cover.webp");
        const result = await (await request("/api/admin/news",{method:"POST",body:data})).json();
        await list(); await select(items.find(item => item.id === result.id));
        msg.textContent = action === "published" ? "เผยแพร่ข่าวแล้ว" : "บันทึกฉบับร่างแล้ว";
    } catch(e) { msg.textContent = e.message; }
    finally { saving = false; $("workspace").inert = false; }
};

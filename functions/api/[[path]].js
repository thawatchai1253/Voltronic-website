import { validNewsLink } from "../../js/news-buttons.js";

const fields = "id,title,summary,body,status,featured,ends,cover,buttons,version,published_at,photo IS NOT NULL AS uploaded";
const respond = (data, status = 200) => Response.json(data, {
    status, headers: { "Cache-Control": "no-store" }
});

async function authorized(request, secret) {
    if (!secret) return false;
    const token = request.headers.get("Authorization") || "";
    const digest = value => crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
    const [a, b] = await Promise.all([digest(token), digest("Bearer " + secret)]);
    return crypto.subtle.timingSafeEqual(a, b);
}

export async function onRequest({request, env}) {
    const url = new URL(request.url);
    const admin = url.pathname === "/api/admin/news";
    const photo = /^\/api\/(admin\/)?photo\/([\w-]+)$/.exec(url.pathname);
    if (!admin && !photo && url.pathname !== "/api/news") return respond({}, 404);
    if ((admin || photo?.[1]) && !await authorized(request, env.NEWS_ADMIN_TOKEN))
        return respond({error:"รหัสผู้ดูแลไม่ถูกต้อง"}, 401);
    if (!env.NEWS_DB) return respond({error:"ยังไม่ได้เชื่อมต่อฐานข้อมูลข่าว"}, 503);
    const db = env.NEWS_DB;
    try {
        if (photo && request.method === "GET") {
            const row = await db.prepare("SELECT photo FROM news WHERE id=? AND photo IS NOT NULL" +
                (photo[1] ? "" : " AND status='published'")).bind(photo[2]).first();
            return row ? new Response(new Uint8Array(row.photo), {headers:{"Content-Type":"image/webp","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}}) : respond({},404);
        }
        if (!photo && request.method === "GET") {
            const {results} = await db.prepare("SELECT " + fields + " FROM news " +
                (admin ? "" : "WHERE status='published' ") + "ORDER BY published_at DESC, rowid ASC").all();
            return respond(results.map(row => ({...row, buttons: JSON.parse(row.buttons), cover:row.uploaded ?
                "/api/" + (admin ? "admin/" : "") + "photo/" + row.id + "?v=" + row.version : row.cover})));
        }
        if (!admin || request.method !== "POST") return respond({},405);
        if (Number(request.headers.get("Content-Length")) > 800000) return respond({error:"ไฟล์ใหญ่เกินไป"},413);
        const form = await request.formData();
        const read = key => String(form.get(key) || "").trim();
        const id = read("id"), title = read("title"), summary = read("summary"), body = read("body");
        const status = read("status"), ends = read("ends");
        if (!title || !summary || !body || title.length > 140 || summary.length > 320 || body.length > 20000 ||
            !["draft","published"].includes(status) || (ends && (!/^\d{4}-\d{2}-\d{2}$/.test(ends) || isNaN(Date.parse(ends)))))
            return respond({error:"ตรวจสอบหัวข้อ คำโปรย เนื้อหา และวันสิ้นสุดอีกครั้ง"},400);
        let buttons = null;
        if (form.has("buttons")) {
            let entries;
            try { entries = JSON.parse(read("buttons")); } catch { entries = null; }
            if (!Array.isArray(entries) || entries.length > 12 || entries.some(entry =>
                !entry || typeof entry.label !== "string" || !entry.label.trim() || entry.label.length > 80 ||
                typeof entry.href !== "string" || !validNewsLink(entry.href)))
                return respond({error:"กรุณาตรวจชื่อปุ่มและลิงก์ของแต่ละปุ่ม"},400);
            buttons = JSON.stringify(entries.map(({label,href}) => ({label:label.trim(),href})));
        }
        let bytes = null;
        const upload = form.get("photo");
        if (upload) {
            if (typeof upload === "string" || upload.size > 700000) return respond({error:"ภาพต้องเล็กกว่า 700 KB"},400);
            bytes = await upload.arrayBuffer();
            const signature = new TextDecoder().decode(bytes.slice(0,12));
            if (!signature.startsWith("RIFF") || signature.slice(8) !== "WEBP") return respond({error:"รูปภาพไม่ถูกต้อง"},400);
        }
        const featured = read("featured") === "on" ? 1 : 0;
        const now = new Date().toISOString();
        if (!id) {
            if (!bytes) return respond({error:"กรุณาเลือกรูปปก"},400);
            const newId = crypto.randomUUID();
            await db.prepare("INSERT INTO news(id,title,summary,body,status,featured,ends,photo,buttons,published_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
                .bind(newId,title,summary,body,status,featured,ends,bytes,buttons,status === "published" ? now : null).run();
            return respond({id:newId},201);
        }
        const result = await db.prepare("UPDATE news SET title=?,summary=?,body=?,status=?,featured=?,ends=?,buttons=COALESCE(?,buttons),photo=COALESCE(?,photo),version=version+1,published_at=CASE WHEN ?='published' THEN COALESCE(published_at,?) ELSE published_at END WHERE id=? AND version=?")
            .bind(title,summary,body,status,featured,ends,buttons,bytes,status,now,id,Number(read("version"))).run();
        return result.meta.changes ? respond({id}) : respond({error:"ข่าวถูกแก้ไขแล้ว กรุณาเปิดรายการล่าสุดก่อนบันทึก"},409);
    } catch (error) {
        console.error("News request failed",error.message);
        return respond({error:"เปิดข้อมูลข่าวไม่สำเร็จ กรุณาลองอีกครั้ง"},500);
    }
}

// เปิดใช้เอฟเฟกต์ค่อยๆ ปรากฏ (ถ้าไฟล์นี้ไม่ถูกโหลด เนื้อหาทุกส่วนจะแสดงตามปกติ)
// ครอบบล็อกไว้ เพราะสคริปต์คลาสสิกใช้ขอบเขตตัวแปรร่วมกัน
// const reduceMotion ใน main.js ทำให้ไฟล์นี้ไม่ถูกรันถ้าประกาศชื่อซ้ำที่ระดับบนสุด
{
document.documentElement.classList.add("js");

const counters = document.querySelectorAll("[data-count]");
const reveals = document.querySelectorAll(".reveal");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function countUp(element){
    const target = Number(element.dataset.count);
    const duration = 1200;
    const start = performance.now();

    function step(now){
        const progress = Math.min((now - start) / duration, 1);

        element.textContent = Math.round(target * (1 - Math.pow(1 - progress, 3)));

        if(progress < 1){
            requestAnimationFrame(step);
        }
    }

    requestAnimationFrame(step);
}

if(reduceMotion || !("IntersectionObserver" in window)){
    reveals.forEach(function(element){
        element.classList.add("visible");
    });
}else{
    const observer = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
            if(!entry.isIntersecting){
                return;
            }

            const element = entry.target;

            element.classList.add("visible");

            if(element.hasAttribute("data-count")){
                countUp(element);
            }

            observer.unobserve(element);
        });
    }, { threshold: 0.2 });

    counters.forEach(function(element){
        element.textContent = "0";
        observer.observe(element);
    });

    reveals.forEach(function(element){
        observer.observe(element);
    });
}

function socialImageRatio(post){
    const image = post.querySelector("img");

    if(image && image.naturalWidth > 0){
        return image.naturalHeight / image.naturalWidth;
    }

    return 1;
}

function placeSocialPost(post, x, y, w, h){
    post.style.setProperty("position", "absolute", "important");
    post.style.setProperty("left", Math.round(x) + "px", "important");
    post.style.setProperty("top", Math.round(y) + "px", "important");
    post.style.setProperty("width", Math.round(w) + "px", "important");
    post.style.setProperty("height", Math.round(h) + "px", "important");
    post.style.setProperty("margin", "0", "important");
}

function layoutSocialGrid(){
    const grid = document.querySelector(".social .jcr-feed-grid, .social .jcr-masonry-grid");

    if(!grid){
        return;
    }

    const posts = Array.from(grid.querySelectorAll(":scope > .jcr-post"));

    if(!posts.length){
        return;
    }

    const width = grid.clientWidth;

    if(!width){
        return;
    }

    // โครงเดียวกับจอคอมพิวเตอร์ทุกขนาด ย่อช่องว่างตามความกว้างของกริด
    const columns = 3;
    const gap = Math.max(3, Math.round(width / 145));
    const columnWidth = (width - gap * (columns - 1)) / columns;
    const columnX = [];
    const columnY = [];

    for(let index = 0; index < columns; index++){
        columnX.push(index * (columnWidth + gap));
        columnY.push(0);
    }

    let start = 0;

    if(columns === 3 && posts.length >= 3){
        const heroWidth = columnWidth * 2 + gap;
        const heroHeight = heroWidth * 0.68;

        placeSocialPost(posts[0], 0, 0, heroWidth, heroHeight);

        const sideHeight = (heroHeight - gap) / 2;

        placeSocialPost(posts[1], columnX[2], 0, columnWidth, sideHeight);
        placeSocialPost(posts[2], columnX[2], sideHeight + gap, columnWidth, sideHeight);

        columnY[0] = heroHeight + gap;
        columnY[1] = heroHeight + gap;
        columnY[2] = heroHeight + gap;
        start = 3;
    }

    for(let index = start; index < posts.length; index++){
        let column = 0;

        for(let next = 1; next < columns; next++){
            if(columnY[next] < columnY[column]){
                column = next;
            }
        }

        const height = columnWidth * socialImageRatio(posts[index]);

        placeSocialPost(posts[index], columnX[column], columnY[column], columnWidth, height);
        columnY[column] += height + gap;

        const image = posts[index].querySelector("img");

        if(image && !image.dataset.socialBound){
            image.dataset.socialBound = "1";
            image.addEventListener("load", layoutSocialGrid);
        }
    }

    const bottom = columnY.reduce(function(max, value){
        return Math.max(max, value);
    }, 0);

    grid.style.setProperty("position", "relative", "important");
    grid.style.setProperty("display", "block", "important");
    grid.style.setProperty("height", Math.max(0, bottom - gap) + "px", "important");
}

function watchSocialGrid(){
    let frame = 0;
    let lock = false;

    function schedule(){
        if(lock){
            return;
        }

        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(layoutSocialGrid);
    }

    document.addEventListener("juicer:feedLoaded", schedule);
    window.addEventListener("resize", schedule);

    const observer = new MutationObserver(schedule);
    const grid = document.querySelector(".social");

    if(grid){
        observer.observe(grid, { attributes: true, childList: true, subtree: true, attributeFilter: ["style"] });
    }

    const original = layoutSocialGrid;

    layoutSocialGrid = function(){
        lock = true;
        original();
        setTimeout(function(){
            lock = false;
        }, 50);
    };

    schedule();
}

watchSocialGrid();
}
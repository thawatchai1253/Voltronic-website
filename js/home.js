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

    if(!image){
        return 1;
    }

    if(image.naturalWidth > 0){
        return image.naturalHeight / image.naturalWidth;
    }

    const width = Number(image.getAttribute("width"));
    const height = Number(image.getAttribute("height"));

    if(width > 0 && height > 0){
        return height / width;
    }

    return 1;
}

function placeSocialPost(post, x, y, w, h){
    post.style.position = "absolute";
    post.style.left = Math.round(x) + "px";
    post.style.top = Math.round(y) + "px";
    post.style.width = Math.round(w) + "px";
    post.style.height = Math.round(h) + "px";
}

function layoutSocialGrid(){
    const grid = document.querySelector(".social-wall");

    if(!grid){
        return;
    }

    const posts = Array.from(grid.querySelectorAll(":scope > .social-post"));

    if(!posts.length){
        return;
    }

    const width = grid.clientWidth;

    if(!width){
        return;
    }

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

    if(posts.length >= 3){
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

    grid.style.position = "relative";
    grid.style.height = Math.max(0, bottom - gap) + "px";
}

function watchSocialGrid(){
    const grid = document.querySelector(".social-wall");

    if(!grid){
        return;
    }

    let frame = 0;

    function schedule(){
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(layoutSocialGrid);
    }

    window.addEventListener("resize", schedule);
    schedule();
}

watchSocialGrid();

function startSocialCards(){
    const wall = document.querySelector(".social-wall");
    const dialog = document.querySelector(".social-card");

    if(!wall || !dialog || typeof dialog.showModal !== "function"){
        return;
    }

    const photo = dialog.querySelector(".social-card-photo");
    const video = dialog.querySelector(".social-card-video");
    const text = dialog.querySelector(".social-card-text");
    const link = dialog.querySelector(".social-card-link");
    let opener = null;

    function stopVideo(){
        if(!video){
            return;
        }

        video.pause();
        video.removeAttribute("src");
        video.load();
        video.hidden = true;
    }

    wall.addEventListener("click", function(event){
        const post = event.target.closest(".social-post");

        if(!post || !wall.contains(post)){
            return;
        }

        event.preventDefault();

        const copy = post.querySelector(".social-copy");
        const caption = copy ? copy.textContent.replace(/\s+/g, " ").trim() : "";
        const image = post.querySelector("img");
        const clip = post.getAttribute("data-video");

        text.textContent = caption;
        text.hidden = !caption;
        link.href = post.href;
        opener = post;
        stopVideo();
        dialog.classList.remove("is-clip");
        dialog.style.removeProperty("--media-ratio");
        dialog.style.removeProperty("--media-w");

        function applyRatio(w, h){
            if(!w || !h){
                return;
            }

            dialog.style.setProperty("--media-ratio", w + " / " + h);
            dialog.style.setProperty("--media-w", String(w / h));
        }

        if(image){
            applyRatio(image.naturalWidth || image.width, image.naturalHeight || image.height);
        }

        if(clip){
            dialog.classList.add("is-clip");
            photo.hidden = true;
            photo.removeAttribute("src");
            video.hidden = false;
            video.poster = image ? image.currentSrc || image.src : "";
            video.src = clip;

            if(!reduceMotion){
                const play = video.play();

                if(play && play.catch){
                    play.catch(function(){});
                }
            }
        }else{
            photo.hidden = false;
            photo.src = image ? image.currentSrc || image.src : "";
            photo.alt = caption ? "" : "โพสต์จาก Instagram ของ VOLTRONIC";
        }

        dialog.showModal();
    });

    video.addEventListener("loadedmetadata", function(){
        if(!video.videoWidth || !video.videoHeight){
            return;
        }

        dialog.style.setProperty("--media-ratio", video.videoWidth + " / " + video.videoHeight);
        dialog.style.setProperty("--media-w", String(video.videoWidth / video.videoHeight));
    });

    dialog.querySelector(".social-card-close").addEventListener("click", function(){
        dialog.close();
    });

    dialog.addEventListener("click", function(event){
        if(event.target === dialog){
            dialog.close();
        }
    });

    dialog.addEventListener("close", function(){
        stopVideo();
        dialog.classList.remove("is-clip");
        dialog.style.removeProperty("--media-ratio");
        dialog.style.removeProperty("--media-w");
        photo.hidden = false;
        photo.removeAttribute("src");

        if(opener){
            opener.focus();
            opener = null;
        }
    });
}

startSocialCards();

function startCoverflow(){
    const stage = document.querySelector(".coverflow-stage");

    if(!stage){
        return;
    }

    const items = [...stage.querySelectorAll(".coverflow-item")];
    const count = items.length;

    if(count < 5){
        return;
    }

    let position = 0;

    function offsetOf(index){
        let delta = index - position;

        delta = ((delta % count) + count) % count;

        if(delta > count / 2){
            delta -= count;
        }

        return delta;
    }

    function render(){
        const stageW = stage.clientWidth;
        const centerH = Math.max(78, Math.min(stageW / 4.5, 280));
        const gap = stageW / 4.25;

        stage.style.height = (centerH + 36) + "px";

        items.forEach(function(item, index){
            const delta = offsetOf(index);
            const distance = Math.abs(delta);
            const near = Math.min(distance, 1);
            const far = Math.max(0, Math.min(distance - 1, 1));
            const scale = distance <= 1 ? 1 - near * 0.14 : 0.86 - far * 0.16;
            const tilt = distance <= 1 ? near * 26 : 26 + far * 20;
            const angle = delta < 0 ? tilt : -tilt;
            const opacity = distance > 2.2 ? Math.max(0, 1 - (distance - 2.2) / 0.45) : 1;

            item.style.height = centerH + "px";
            item.classList.toggle("is-center", distance < 0.35);
            item.classList.toggle("is-side", distance >= 0.35 && opacity > 0.08);
            item.style.opacity = String(opacity);
            item.style.zIndex = String(Math.round(20 - distance * 4));
            item.style.transform = "translate(-50%, -50%) translateX(" + (delta * gap) + "px) rotateY(" + angle + "deg) scale(" + scale + ")";
        });
    }

    render();
    window.addEventListener("resize", render);
}

startCoverflow();

function startHeroVideo(){
    const box = document.querySelector(".hero-video");
    const video = box && box.querySelector("video");

    if(!box || !video || reduceMotion){
        return;
    }

    function show(){
        box.classList.add("is-ready");
    }

    function kick(){
        if(box.classList.contains("is-ready")){
            return;
        }

        if(video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE || video.error){
            video.load();
        }

        const play = video.play();

        if(play && play.catch){
            play.catch(function(){});
        }
    }

    video.addEventListener("playing", show);
    video.addEventListener("error", function(){
        if(!box.classList.contains("is-ready")){
            video.load();
        }
    });

    if(!("IntersectionObserver" in window)){
        kick();
        return;
    }

    const observer = new IntersectionObserver(function(entries){
        if(!entries.some(function(entry){
            return entry.isIntersecting;
        })){
            return;
        }

        kick();
        observer.disconnect();
    }, { rootMargin: "240px" });

    observer.observe(box);
}

startHeroVideo();

function watchSocialReveal(){
    const posts = document.querySelectorAll(".social-wall .social-post");

    posts.forEach(function(post, index){
        post.style.setProperty("--i", String(index % 3));
    });

    if(reduceMotion || !("IntersectionObserver" in window)){
        posts.forEach(function(post){
            post.classList.add("is-in");
        });
        return;
    }

    const observer = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
            if(!entry.isIntersecting){
                return;
            }

            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.16 });

    posts.forEach(function(post){
        observer.observe(post);
    });
}

watchSocialReveal();
}
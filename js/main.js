const banner = document.querySelector(".banner");
const VIDEO_ID = "S8by2dvYg-Y";

// เวลาที่แต่ละสไลด์แสดง (มิลลิวินาที) 6000 = 6 วินาที
const SLIDE_TIME = 6000;

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let current = 0;
let timer = null;

banner.style.setProperty("--slide-time", SLIDE_TIME + "ms");

function showSlide(index){
    clearTimeout(timer);
    const slides = banner.querySelectorAll(".slide");
    const dots = banner.querySelectorAll(".dot");
    const slideBgs = banner.querySelectorAll(".slide-bg");
    if (!slides.length) return;
    current = (index + slides.length) % slides.length;

    slides.forEach(function(slide, i){
        slide.classList.toggle("active", i === current);
    });

    // เปลี่ยนรูปพื้นหลังให้ตรงกับสไลด์ปัจจุบัน
    slideBgs.forEach(function(bg, i){
        bg.classList.toggle("active", i === current);
    });

    dots.forEach(function(dot){
        dot.classList.remove("active");
    });

    // บังคับให้เบราว์เซอร์คำนวณใหม่ เพื่อให้แถบเวลาเริ่มวิ่งจาก 0 ทุกครั้ง
    void banner.offsetWidth;
    dots[current].classList.add("active");

    clearTimeout(timer);

    if(!reduceMotion && slides.length > 1){
        timer = setTimeout(function(){
            showSlide(current + 1);
        }, SLIDE_TIME);
    }
}

banner.addEventListener("click", event => {
    const dots = Array.from(banner.querySelectorAll(".dot"));
    const index = dots.indexOf(event.target.closest(".dot"));
    if (index >= 0) showSlide(index);
});
banner.addEventListener("newschange", () => showSlide(0));

showSlide(0);

function onYouTubeIframeAPIReady(){
    new YT.Player("yt-player", {
        videoId: VIDEO_ID,
        host: "https://www.youtube-nocookie.com",
        playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0
        },
        events: {
            onReady: function(e){
                e.target.mute();
                e.target.playVideo();
            },
            onStateChange: function(e){
                if(e.data === YT.PlayerState.ENDED){
                    e.target.seekTo(0);
                    e.target.playVideo();
                }
            }
        }
    });
}

const apiScript = document.createElement("script");
apiScript.src = "https://www.youtube.com/iframe_api";
document.head.appendChild(apiScript);
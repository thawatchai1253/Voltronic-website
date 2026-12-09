import * as THREE from "./vendor/three/three.module.js?v=9";
import { GLTFLoader } from "./vendor/three/jsm/loaders/GLTFLoader.js?v=6";
import { MeshoptDecoder } from "./vendor/three/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "./vendor/three/jsm/environments/RoomEnvironment.js?v=1";

const stage = document.querySelector(".brand-stage");
const canvas = document.querySelector(".brand-cans");
const letters = stage ? [...stage.querySelectorAll(".brand-letters span")] : [];

if (!stage || !canvas) {
    throw new Error("brand stage missing");
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const models = [
    "models/0W20_GT2_ASR_v8_lite.glb",
    "models/5W30_GT2_GrandTouring_v8_lite.glb",
    "models/5W40_GT2_GrandTouring_v8_lite.glb"
];

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(22, 1, 0.01, 20);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.9;
pmrem.dispose();

const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(-0.6, 1.2, 0.9);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.35);
fill.position.set(0.8, 0.4, 0.6);
scene.add(fill);

const root = new THREE.Group();
root.scale.setScalar(0.4);
scene.add(root);
const cans = [];

function prepareCan(object) {
    const anisotropy = renderer.capabilities.getMaxAnisotropy();

    object.traverse(function (mesh) {
        if (!mesh.isMesh || !mesh.material) {
            return;
        }

        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach(function (material) {
            if (material.map) {
                material.map.anisotropy = anisotropy;
            }
        });
    });
}

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

models.forEach(function (url, index) {
    loader.load(url, function (gltf) {
        const object = gltf.scene;
        const box = new THREE.Box3().setFromObject(object);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        object.position.sub(center);
        const pivot = new THREE.Group();
        pivot.add(object);
        pivot.scale.setScalar(1 / Math.max(size.y, 0.001));
        pivot.position.x = (index - 1) * 1.12;
        prepareCan(object);
        root.add(pivot);
        cans[index] = pivot;
        kick();
    });
});

function fitLetters() {
    const row = stage.querySelector(".brand-letters");

    if (!row) {
        return;
    }

    row.style.fontSize = "";
}

function resize() {
    fitLetters();
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(0.9 / half, 1.55 / (half * camera.aspect));
    const visibleH = 2 * distance * half;
    const visibleW = visibleH * camera.aspect;
    const scaleForWidth = (visibleW * 0.7) / 2.8;
    const scaleForHeight = visibleH * 0.9;
    const scale = Math.min(scaleForWidth, scaleForHeight);
    root.scale.setScalar(scale);
    const span = Math.min(0.92, (2.8 * scale) / visibleW);
    if (stage.parentElement) {
        stage.parentElement.style.setProperty("--can-span", span.toFixed(4));
    }
    root.position.y = 0;
    camera.position.set(0, 0.02, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
}

let pointerX = 0;
let pointerY = 0;
let smoothX = 0;
let smoothY = 0;
let scrollTilt = 0;
let frameId = 0;
let watching = true;

function frame() {
    frameId = 0;

    if (!watching) {
        return;
    }

    smoothX += (pointerX - smoothX) * 0.12;
    smoothY += (pointerY - smoothY) * 0.12;

    const rect = stage.getBoundingClientRect();
    const passed = (window.innerHeight * 0.45 - rect.top) / window.innerHeight;
    const nextTilt = Math.max(-0.6, Math.min(0.6, passed));

    scrollTilt += (nextTilt - scrollTilt) * 0.2;

    const yaw = smoothX * 0.45 + scrollTilt * 0.35;
    cans.forEach(function (can) {
        if (!can) {
            return;
        }

        can.rotation.y = yaw;
        can.rotation.x = smoothY * -0.12;
    });

    letters.forEach(function (letter, index) {
        const mid = index / (letters.length - 1) - 0.5;
        const rise = (1 - Math.abs(mid)) * smoothY * -28;
        const turn = smoothX * 8 - mid * smoothX * 14;

        letter.style.transform = reduceMotion
            ? "none"
            : "translate3d(0,0," + rise + "px) rotateY(" + turn + "deg)";
    });

    renderer.render(scene, camera);

    const settled = Math.abs(pointerX - smoothX) < 0.004
        && Math.abs(pointerY - smoothY) < 0.004
        && Math.abs(nextTilt - scrollTilt) < 0.004;

    if (!reduceMotion && !settled) {
        frameId = requestAnimationFrame(frame);
    }
}

function kick() {
    if (!frameId && watching) {
        frameId = requestAnimationFrame(frame);
    }
}

function onPointerMove(event) {
    const rect = stage.getBoundingClientRect();

    if (!rect.width || !rect.height) {
        return;
    }

    pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    kick();
}

function onPointerLeave() {
    pointerX = 0;
    pointerY = 0;
    kick();
}

stage.addEventListener("pointermove", onPointerMove);
stage.addEventListener("pointerleave", onPointerLeave);
window.addEventListener("resize", function () {
    resize();
    kick();
});
window.addEventListener("scroll", function () {
    if (watching) {
        kick();
    }
}, { passive: true });

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(function (entries) {
        watching = entries.some(function (entry) {
            return entry.isIntersecting;
        });

        if (watching) {
            kick();
        } else if (frameId) {
            cancelAnimationFrame(frameId);
            frameId = 0;
        }
    }, { threshold: 0.08 });

    observer.observe(stage);
}

resize();
kick();
stage.querySelectorAll(".brand-letters img").forEach(function (img) {
    if (!img.complete) {
        img.addEventListener("load", resize, { once: true });
    }
});
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(resize);
}

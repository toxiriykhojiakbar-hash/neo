const DB = "cinematica";
const STORE = "videos";

let db;
let role = localStorage.getItem("role") || "guest";

// ----------------- INIT DB -----------------
function initDB() {
    const req = indexedDB.open(DB, 1);

    req.onupgradeneeded = e => {
        db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
            db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        }
    };

    req.onsuccess = e => {
        db = e.target.result;
        start();
    };

    req.onerror = e => console.error("Ошибка открытия БД", e);
}

// ----------------- START -----------------
function start() {
    const info = document.getElementById("userInfo");

    if (role === "creator") {
        info.innerText = "Вы вошли как создатель";
        document.getElementById("uploadDiv").style.display = "flex";
    } else {
        info.innerText = "Вы вошли как гость";
        document.getElementById("uploadDiv").style.display = "none";
    }

    render();
}

// ----------------- ADD VIDEO -----------------
function addVideo(file) {
    if (role !== "creator") return;

    const category = document.getElementById("category").value;
    const reader = new FileReader();

    reader.onload = () => {
        const dataURL = reader.result;

        // 🔹 сразу добавляем в grid визуально
        const grid = document.getElementById("grid");

        const card = document.createElement("div");
        card.className = "card bg-base-100 shadow relative";

        if (role === "creator") {
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-xs btn-error absolute top-2 right-2 z-10";
            delBtn.innerText = "✕";
            delBtn.onclick = () => {
                deleteVideoInDB(dataURL);
                card.remove();
            };
            card.appendChild(delBtn);
        }

        const video = document.createElement("video");
        video.src = dataURL;
        video.onclick = () => play(dataURL, file.name);
        video.ondblclick = () => fullscreenVideo(video);
        video.className = "h-40 w-full object-cover cursor-pointer";

        const pDiv = document.createElement("div");
        pDiv.className = "p-2";
        const p = document.createElement("p");
        p.className = "text-sm truncate";
        p.innerText = file.name;
        pDiv.appendChild(p);

        card.appendChild(video);
        card.appendChild(pDiv);
        grid.prepend(card); // добавляем в начало

        // 🔹 теперь сохраняем в IndexedDB
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        store.add({
            name: file.name,
            data: dataURL,
            category
        });
    };

    reader.readAsDataURL(file);
}

// ----------------- DELETE VIDEO -----------------
function deleteVideoInDB(dataURL) {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);

    const getAllReq = store.getAll();
    getAllReq.onsuccess = () => {
        const vids = getAllReq.result;
        const vid = vids.find(v => v.data === dataURL);
        if (vid) {
            store.delete(vid.id);
        }
    };
}

// ----------------- GET VIDEOS -----------------
function getVideos() {
    return new Promise(res => {
        const tx = db.transaction(STORE, "readonly");
        const req = tx.objectStore(STORE).getAll();
        req.onsuccess = () => res(req.result);
        req.onerror = () => res([]);
    });
}

// ----------------- RENDER -----------------
async function render(filter = "all") {
    const vids = await getVideos();
    const grid = document.getElementById("grid");
    grid.innerHTML = "";

    vids.forEach(v => {
        if (filter !== "all" && v.category !== filter) return;

        const card = document.createElement("div");
        card.className = "card bg-base-100 shadow relative";

        if (role === "creator") {
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-xs btn-error absolute top-2 right-2 z-10";
            delBtn.innerText = "✕";
            delBtn.onclick = () => {
                deleteVideoInDB(v.data);
                card.remove();
            };
            card.appendChild(delBtn);
        }

        const video = document.createElement("video");
        video.src = v.data;
        video.onclick = () => play(v.data, v.name);
        video.ondblclick = () => fullscreenVideo(video);
        video.className = "h-40 w-full object-cover cursor-pointer";

        const pDiv = document.createElement("div");
        pDiv.className = "p-2";
        const p = document.createElement("p");
        p.className = "text-sm truncate";
        p.innerText = v.name;
        pDiv.appendChild(p);

        card.appendChild(video);
        card.appendChild(pDiv);

        grid.appendChild(card);
    });
}

// ----------------- PLAY -----------------
function play(src, name) {
    const player = document.getElementById("player");
    const modal = document.getElementById("modal");

    player.src = src;
    player.currentTime = 0;
    document.getElementById("title").innerText = name;

    modal.showModal();
    player.play().catch(() => {});
}

// ----------------- FULLSCREEN -----------------
function goFullscreen() {
    const player = document.getElementById("player");
    if (player.requestFullscreen) player.requestFullscreen();
}

function fullscreenVideo(video) {
    if (video.requestFullscreen) video.requestFullscreen();
}

// ----------------- CLOSE MODAL -----------------
function closeModal() {
    const player = document.getElementById("player");
    player.pause();
    player.src = "";

    const modal = document.getElementById("modal");
    modal.close();

    if (document.fullscreenElement) {
        document.exitFullscreen();
    }
}

// ----------------- SEARCH -----------------
document.getElementById("searchInput").addEventListener("input", async e => {
    const val = e.target.value.toLowerCase();
    const vids = await getVideos();
    const grid = document.getElementById("grid");
    grid.innerHTML = "";

    vids.filter(v => v.name.toLowerCase().includes(val)).forEach(v => {
        const card = document.createElement("div");
        card.className = "card bg-base-100 shadow relative";

        if (role === "creator") {
            const delBtn = document.createElement("button");
            delBtn.className = "btn btn-xs btn-error absolute top-2 right-2 z-10";
            delBtn.innerText = "✕";
            delBtn.onclick = () => {
                deleteVideoInDB(v.data);
                card.remove();
            };
            card.appendChild(delBtn);
        }

        const video = document.createElement("video");
        video.src = v.data;
        video.onclick = () => play(v.data, v.name);
        video.ondblclick = () => fullscreenVideo(video);
        video.className = "h-40 w-full object-cover cursor-pointer";

        const pDiv = document.createElement("div");
        pDiv.className = "p-2";
        const p = document.createElement("p");
        p.className = "text-sm truncate";
        p.innerText = v.name;
        pDiv.appendChild(p);

        card.appendChild(video);
        card.appendChild(pDiv);
        grid.appendChild(card);
    });
});

// ----------------- THEME -----------------
function toggleTheme() {
    const html = document.documentElement;
    const t = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", t);
    localStorage.setItem("theme", t);
}

(function () {
    const t = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", t);
})();

// ----------------- VIDEO INPUT -----------------
const videoInput = document.getElementById("videoInput");
videoInput.addEventListener("change", e => {
    const files = [...e.target.files];
    files.forEach(file => addVideo(file));
    videoInput.value = "";
});

// ----------------- INIT -----------------
initDB();
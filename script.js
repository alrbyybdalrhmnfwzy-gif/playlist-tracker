// حط الـ API Key الجديد بتاعك هنا
const API_KEY = "AIzaSyAxdPUC-k1agKtL9LQ0TQ5Veis9j8pa7-8";

let videos = [];
let completedVideos = new Set();
let currentPlaylistId = null;

async function loadPlaylist() {

    const link = document.getElementById("playlistLink").value.trim();
    const message = document.getElementById("message");
    const button = document.getElementById("loadBtn");

    message.textContent = "";
    message.style.color = "#dc2626";

    const playlistId = getPlaylistId(link);

    if (!playlistId) {
        message.textContent = "Please enter a valid YouTube playlist link.";
        return;
    }

    if (API_KEY === "YOUR_API_KEY_HERE") {
        message.textContent = "Please add your YouTube API Key first.";
        return;
    }

    button.disabled = true;
    button.textContent = "Loading...";

    try {

        let allVideos = [];
        let nextPageToken = "";

        do {

            let url =
                `https://www.googleapis.com/youtube/v3/playlistItems` +
                `?part=snippet&maxResults=50` +
                `&playlistId=${encodeURIComponent(playlistId)}` +
                `&key=${API_KEY}`;

            if (nextPageToken) {
                url += `&pageToken=${encodeURIComponent(nextPageToken)}`;
            }

            const response = await fetch(url);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error?.message || "Could not load playlist."
                );
            }

            allVideos.push(...data.items);

            nextPageToken = data.nextPageToken || "";

        } while (nextPageToken);

        const newVideos = allVideos.map(item => ({
            id: item.snippet.resourceId.videoId,
            title: item.snippet.title
        }));

        if (newVideos.length === 0) {
            throw new Error("This playlist has no available videos.");
        }

        await addDurations(newVideos);

        // بنغير البيانات بعد ما كل حاجة تتحمل بنجاح
        videos = newVideos;
        currentPlaylistId = playlistId;

        const saved = localStorage.getItem("completed_" + playlistId);
        const validIds = new Set(videos.map(video => video.id));

        // بنشيل الفيديوهات المحفوظة اللي مبقتش موجودة
        completedVideos = new Set(
            (saved ? JSON.parse(saved) : []).filter(id => validIds.has(id))
        );

        renderVideos();
        updateProgress();

        document.getElementById("playlistSection")
            .classList.remove("hidden");

        message.style.color = "#16a34a";
        message.textContent = "Playlist loaded successfully!";

    } catch (error) {

        message.textContent = error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Load Playlist";

    }
}


async function addDurations(list) {

    // الـ API بياخد 50 فيديو بس في المرة
    for (let i = 0; i < list.length; i += 50) {

        const batch = list.slice(i, i + 50);
        const ids = batch.map(video => video.id).join(",");

        const url =
            `https://www.googleapis.com/youtube/v3/videos` +
            `?part=contentDetails&id=${ids}&key=${API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || "Could not load durations."
            );
        }

        const durations = new Map(
            data.items.map(item => [item.id, item.contentDetails.duration])
        );

        batch.forEach(video => {
            video.duration = formatDuration(durations.get(video.id));
        });
    }
}


// بتحول PT1H5M9S إلى 1:05:09
function formatDuration(iso) {

    if (!iso) return "N/A"; // فيديو خاص أو ممسوح

    const [, d = 0, h = 0, m = 0, s = 0] =
        iso.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/);

    const hours = Number(d) * 24 + Number(h);
    const seconds = String(s).padStart(2, "0");

    return hours > 0
        ? `${hours}:${String(m).padStart(2, "0")}:${seconds}`
        : `${m}:${seconds}`;
}


function getPlaylistId(link) {

    try {
        return new URL(link).searchParams.get("list");
    } catch {
        return null;
    }
}


function renderVideos() {

    const videoList = document.getElementById("videoList");

    videoList.innerHTML = "";

    videos.forEach((video, index) => {

        const isCompleted = completedVideos.has(video.id);

        const item = document.createElement("div");
        item.className = "video-item";

        if (isCompleted) {
            item.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = isCompleted;

        checkbox.addEventListener("change", () => {

            if (checkbox.checked) {
                completedVideos.add(video.id);
            } else {
                completedVideos.delete(video.id);
            }

            saveProgress();
            renderVideos();
            updateProgress();

        });

        const title = document.createElement("span");
        title.className = "video-title";
        title.textContent = `${index + 1}. ${video.title}`;

        const duration = document.createElement("span");
        duration.className = "video-duration";
        duration.textContent = video.duration;

        item.appendChild(checkbox);
        item.appendChild(title);
        item.appendChild(duration);

        videoList.appendChild(item);

    });
}


function saveProgress() {

    if (currentPlaylistId) {
        localStorage.setItem(
            "completed_" + currentPlaylistId,
            JSON.stringify([...completedVideos])
        );
    }
}


function updateProgress() {

    const total = videos.length;

    const completed = videos.filter(video =>
        completedVideos.has(video.id)
    ).length;

    const percentage = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    document.getElementById("totalVideos").textContent = total;
    document.getElementById("completedVideos").textContent = completed;
    document.getElementById("remainingVideos").textContent = total - completed;
    document.getElementById("percentage").textContent = percentage + "%";
    document.getElementById("progressFill").style.width = percentage + "%";
}

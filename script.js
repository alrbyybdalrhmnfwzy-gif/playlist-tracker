
const API_KEY = "AIzaSyAxdPUC-k1agKtL9LQ0TQ5Veis9j8pa7-8";

let videos = [];
let completedVideos = new Set();

async function loadPlaylist() {

    const link = document.getElementById("playlistLink").value.trim();
    const message = document.getElementById("message");
    const button = document.getElementById("loadBtn");

    message.textContent = "";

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

        videos = allVideos.map(item => ({
            id: item.snippet.resourceId.videoId,
            title: item.snippet.title
        }));

        if (videos.length === 0) {
            throw new Error("This playlist has no available videos.");
        }

        const saved = localStorage.getItem(
            "completed_" + playlistId
        );

        completedVideos = new Set(
            saved ? JSON.parse(saved) : []
        );

        // Remove saved IDs that no longer exist
        const validIds = new Set(videos.map(video => video.id));

        completedVideos = new Set(
            [...completedVideos].filter(id => validIds.has(id))
        );

        renderVideos();
        updateProgress();

        document.getElementById("playlistSection")
            .classList.remove("hidden");

        message.style.color = "#16a34a";
        message.textContent = "Playlist loaded successfully!";

    } catch (error) {

        message.style.color = "#dc2626";
        message.textContent = error.message;

    } finally {

        button.disabled = false;
        button.textContent = "Load Playlist";

    }
}


function getPlaylistId(link) {

    try {
        const url = new URL(link);

        return url.searchParams.get("list");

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

        item.appendChild(checkbox);
        item.appendChild(title);

        videoList.appendChild(item);

    });
}


function saveProgress() {

    const link = document.getElementById("playlistLink").value.trim();
    const playlistId = getPlaylistId(link);

    if (playlistId) {
        localStorage.setItem(
            "completed_" + playlistId,
            JSON.stringify([...completedVideos])
        );
    }
}


function updateProgress() {

    const total = videos.length;
    const completed = videos.filter(video =>
        completedVideos.has(video.id)
    ).length;

    const remaining = total - completed;

    const percentage = total > 0
        ? Math.round((completed / total) * 100)
        : 0;

    document.getElementById("totalVideos").textContent = total;

    document.getElementById("completedVideos")
        .textContent = completed;

    document.getElementById("remainingVideos")
        .textContent = remaining;

    document.getElementById("percentage")
        .textContent = percentage + "%";

    document.getElementById("progressFill")
        .style.width = percentage + "%";
}

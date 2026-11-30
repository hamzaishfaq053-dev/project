/* =================================
   STUDYFLOW ADVANCED SETTINGS
================================= */

// Get saved settings
let settings = JSON.parse(
    localStorage.getItem("studyFlowSettings")
) || {};

function saveSettings() {
    localStorage.setItem(
        "studyFlowSettings",
        JSON.stringify(settings)
    );
}

// PROFILE SETTINGS
const profileForm = document.getElementById("profileForm");

const studentName = document.getElementById("studentName");
const studentEmail = document.getElementById("studentEmail");
const studentCourse = document.getElementById("studentCourse");
const profileMessage = document.getElementById("profileMessage");

// Load saved profile
studentName.value = settings.name || "";
studentEmail.value = settings.email || "";
studentCourse.value = settings.course || "";

profileForm.addEventListener("submit", function(event) {
    event.preventDefault();

    settings.name = studentName.value.trim();
    settings.email = studentEmail.value.trim();
    settings.course = studentCourse.value.trim();

    saveSettings();

    profileMessage.textContent = "Profile saved successfully!";
});

// THEME SETTINGS
const darkModeToggle = document.getElementById("darkModeToggle");

let savedTheme = localStorage.getItem("studyFlowTheme") || "light";

function applyTheme() {
    document.body.classList.toggle(
        "dark-mode",
        savedTheme === "dark"
    );

    darkModeToggle.checked = savedTheme === "dark";
}

applyTheme();

darkModeToggle.addEventListener("change", function() {
    savedTheme = this.checked ? "dark" : "light";

    localStorage.setItem("studyFlowTheme", savedTheme);

    applyTheme();
});

// NOTIFICATION SETTINGS
const notificationToggle =
    document.getElementById("notificationToggle");

notificationToggle.checked =
    settings.notifications !== false;

notificationToggle.addEventListener("change", function() {
    settings.notifications = this.checked;
    saveSettings();
});

// DAILY STUDY GOAL
const dailyGoal = document.getElementById("dailyGoal");
const saveGoal = document.getElementById("saveGoal");
const goalMessage = document.getElementById("goalMessage");

dailyGoal.value = settings.dailyGoal || 4;

saveGoal.addEventListener("click", function() {
    const hours = Number(dailyGoal.value);

    if (!Number.isInteger(hours) || hours < 1 || hours > 24) {
        goalMessage.textContent =
            "Please enter a whole number between 1 and 24.";
        return;
    }

    settings.dailyGoal = hours;
    saveSettings();

    goalMessage.textContent =
        "Your daily study goal has been saved!";
});

// BACKUP DATA
const backupButton = document.getElementById("backupButton");
const dataMessage = document.getElementById("dataMessage");

backupButton.addEventListener("click", function() {

    const backupData = {};

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key.startsWith("studyFlow")) {
            backupData[key] = localStorage.getItem(key);
        }
    }

    const file = new Blob(
        [JSON.stringify(backupData, null, 4)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");
    link.href = url;
    link.download = "StudyFlow-Backup.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    dataMessage.textContent =
        "Your StudyFlow backup has been downloaded!";
});

// RESTORE BACKUP
const restoreFile = document.getElementById("restoreFile");
const restoreButton = document.getElementById("restoreButton");

restoreButton.addEventListener("click", function() {

    const file = restoreFile.files[0];

    if (!file) {
        dataMessage.textContent =
            "Please select a backup JSON file first.";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        try {
            const backupData = JSON.parse(event.target.result);

            if (
                !backupData ||
                typeof backupData !== "object" ||
                Array.isArray(backupData) ||
                Object.keys(backupData).length === 0 ||
                Object.keys(backupData).some(
                    key => !key.startsWith("studyFlow")
                )
            ) {
                throw new Error("Invalid backup");
            }

            const confirmed = confirm(
                "Restore backup? Your current StudyFlow data will be replaced."
            );

            if (!confirmed) return;

            Object.entries(backupData).forEach(([key, value]) => {
                localStorage.setItem(key, value);
            });

            dataMessage.textContent =
                "Backup restored! Reloading StudyFlow...";

            setTimeout(function() {
                location.reload();
            }, 1000);

        } catch (error) {
            dataMessage.textContent =
                "Invalid backup file. Please select a valid StudyFlow backup.";
        }
    };

    reader.readAsText(file);
});

// RESET DATA
const resetButton = document.getElementById("resetButton");

resetButton.addEventListener("click", function() {

    const confirmed = confirm(
        "Are you sure? This will permanently delete your saved StudyFlow data."
    );

    if (!confirmed) return;

    const keysToDelete = [];

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key.startsWith("studyFlow")) {
            keysToDelete.push(key);
        }
    }

    keysToDelete.forEach(key => {
        localStorage.removeItem(key);
    });

    dataMessage.textContent =
        "StudyFlow data has been reset.";

    setTimeout(function() {
        location.reload();
    }, 1000);
});
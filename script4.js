/* ==================================
   STUDYFLOW SMART STUDY PLANNER
   ================================== */


/* 1. SAVE TASKS IN BROWSER */

let tasks = JSON.parse(
    localStorage.getItem("studyFlowTasks")
) || [];


function saveTasks() {

    localStorage.setItem(
        "studyFlowTasks",
        JSON.stringify(tasks)
    );

}


/* 2. TASK MANAGEMENT */

const taskList = document.getElementById("taskList");

const addTaskButton =
    document.getElementById("addTaskButton");

const taskDialog =
    document.getElementById("taskDialog");

const taskForm =
    document.getElementById("taskForm");

const closeDialog =
    document.getElementById("closeDialog");


function renderTasks() {

    if (!taskList) return;

    taskList.innerHTML = "";

    tasks.forEach(function(task, index) {

        const item = document.createElement("div");

        item.className = "task-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        checkbox.addEventListener("change", async function() {

    task.completed = checkbox.checked;
    task.completedAt = checkbox.checked
        ? new Date().toISOString()
        : null;

    saveTasks();
    renderTasks();
    updateStatistics();
    drawProgress();

    if (task.databaseId) {

        try {

            const response = await fetch(
                `/api/tasks/${task.databaseId}`,
                {
                    method: "PUT",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        title: task.name,
                        details: task.subject || "",
                        date: task.date || "",
                        status: task.completed
                            ? "Completed"
                            : "Pending"
                    })
                }
            );

            if (!response.ok) {
                console.error("Task status update failed");
            }

        } catch (error) {
            console.error("Task update error:", error);
        }

    }

});

        const name = document.createElement("span");
        name.textContent = task.name;

        if (task.completed) {
            name.style.textDecoration = "line-through";
            name.style.opacity = "0.5";
        }

        const time = document.createElement("time");
        time.textContent = task.date || task.time || "";

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "✕";
        deleteButton.className = "delete-task";

        deleteButton.addEventListener("click", function() {

            tasks.splice(index, 1);

            saveTasks();
            renderTasks();
            updateStatistics();
            renderDeadlines();
            drawProgress();

        });

        item.append(checkbox, name, time, deleteButton);

        taskList.appendChild(item);

    });

}


/* OPEN ADD TASK FORM */

if (addTaskButton && taskDialog) {

    addTaskButton.addEventListener("click", function() {

        taskDialog.showModal();

    });

}


/* CLOSE TASK FORM */

if (closeDialog && taskDialog) {

    closeDialog.addEventListener("click", function() {

        taskDialog.close();

    });

}


/* SAVE NEW TASK */

if (taskForm) {

    taskForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const name =
            document.getElementById("taskName").value.trim();

        const subject =
            document.getElementById("taskSubject")?.value || "";

        const date =
            document.getElementById("taskDate")?.value || "";

        const time =
            document.getElementById("taskTime")?.value || "";

        if (!name) return;

        tasks.push({

            id: Date.now(),
            name: name,
            subject: subject,
            date: date,
            time: time,
            completed: false,
            completedAt: null

        });
       // SAVE TASK IN PYTHON DATABASE
const newTask = tasks[tasks.length - 1];

fetch("/api/tasks", {
    method: "POST",
    credentials: "same-origin",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        title: newTask.name,
        details: newTask.subject + " | Time: " + newTask.time,
        date: newTask.date,
        status: "Pending"
    })
})
.then(async response => {

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Task save failed");
    }

    console.log("Task saved in Python database:", data);

})
.catch(error => {

    console.error("Python Task Error:", error);
    alert("Python Database Error: " + error.message);

});

        saveTasks();
        renderTasks();
        updateStatistics();
        renderDeadlines();
        drawProgress();

        taskForm.reset();

        if (taskDialog) {
            taskDialog.close();
        }

    });

}


/* 3. DASHBOARD STATISTICS */

function updateStatistics() {

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const total = tasks.length;

    const completedElement =
        document.getElementById("completedTasks");

    if (completedElement) {
        completedElement.textContent = completed;
    }

    const progress = total
        ? Math.round((completed / total) * 100)
        : 0;

    const progressElement =
        document.getElementById("overallProgress");

    if (progressElement) {
        progressElement.textContent = progress + "%";
    }

    const progressBar =
        document.querySelector(".stat-card progress");

    if (progressBar) {
        progressBar.value = progress;
    }

}

/* 4. REAL WEEKLY STUDY PROGRESS */

function drawProgress() {

    const canvas = document.getElementById("studyChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (!width || !height) return;

    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    // Count completed tasks for each day
    const completedPerDay = [0, 0, 0, 0, 0, 0, 0];

    const today = new Date();
    const monday = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const dayNumber = (today.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - dayNumber);

    tasks.forEach(function(task) {

        if (!task.completed || !task.completedAt) return;

        const completedDate = new Date(task.completedAt);

        const difference = Math.floor(
            (new Date(
                completedDate.getFullYear(),
                completedDate.getMonth(),
                completedDate.getDate()
            ) - monday) / 86400000
        );

        if (difference >= 0 && difference < 7) {
            completedPerDay[difference]++;
        }

    });

    const maxTasks = Math.max(
        5,
        Math.ceil(Math.max(...completedPerDay) / 5) * 5
    );

    const left = 38;
    const right = 12;
    const top = 15;
    const bottom = 35;

    const graphHeight = height - top - bottom;
    const graphWidth = width - left - right;

    ctx.font = "11px Arial";
    ctx.textAlign = "right";

    // Horizontal lines
    for (let i = 0; i <= 5; i++) {

        const value = Math.round(maxTasks * i / 5);

        const y = top + graphHeight -
            (value / maxTasks) * graphHeight;

        ctx.strokeStyle = "#e9e5f5";
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(width - right, y);
        ctx.stroke();

        ctx.fillStyle = "#555";
        ctx.fillText(value, left - 8, y + 4);

    }

    const slot = graphWidth / 7;
    const barWidth = Math.min(35, slot * 0.55);

    completedPerDay.forEach(function(value, index) {

        const barHeight =
            (value / maxTasks) * graphHeight;

        const x = left + index * slot +
            (slot - barWidth) / 2;

        const y = top + graphHeight - barHeight;

        const gradient = ctx.createLinearGradient(
            0, y, 0, y + barHeight
        );

        gradient.addColorStop(0, "#55c4f5");
        gradient.addColorStop(1, "#7034ed");

        ctx.fillStyle = gradient;

        ctx.beginPath();

        ctx.roundRect(
            x, y, barWidth, barHeight,
            [7, 7, 0, 0]
        );

        ctx.fill();

        ctx.fillStyle = "#292044";
        ctx.textAlign = "center";

        ctx.fillText(
            days[index],
            x + barWidth / 2,
            height - 10
        );

    });

}

window.addEventListener("resize", drawProgress);

/* 5. STUDY CALENDAR */

const calendarGrid =
    document.getElementById("calendarGrid");

const monthTitle =
    document.getElementById("monthTitle");

const previousMonth =
    document.getElementById("previousMonth");

const nextMonth =
    document.getElementById("nextMonth");

let calendarDate = new Date();

function createCalendar() {

    if (!calendarGrid || !monthTitle) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay =
        new Date(year, month, 1).getDay();

    const totalDays =
        new Date(year, month + 1, 0).getDate();

    monthTitle.textContent =
        calendarDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

    calendarGrid.innerHTML = "";

    const weekdays = [
        "Sun", "Mon", "Tue",
        "Wed", "Thu", "Fri", "Sat"
    ];

    weekdays.forEach(function(day) {

        const heading = document.createElement("span");

        heading.textContent = day;
        heading.className = "weekday";

        calendarGrid.appendChild(heading);

    });

    for (let i = 0; i < firstDay; i++) {

        const empty = document.createElement("span");

        calendarGrid.appendChild(empty);

    }

    for (let day = 1; day <= totalDays; day++) {

        const dateBox = document.createElement("span");

        dateBox.textContent = day;
        dateBox.className = "day";

        const dateKey =
            year + "-" +
            String(month + 1).padStart(2, "0") + "-" +
            String(day).padStart(2, "0");

        const today = new Date();

        if (
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
        ) {
            dateBox.classList.add("today");
        }

        const hasTask = tasks.some(
            task => task.date === dateKey
        );

        if (hasTask) {
            dateBox.classList.add("has-task");
            dateBox.title = "Task deadline";
        }

        calendarGrid.appendChild(dateBox);

    }

}

if (previousMonth) {

    previousMonth.addEventListener("click", function() {

        calendarDate.setMonth(
            calendarDate.getMonth() - 1
        );

        createCalendar();

    });

}

if (nextMonth) {

    nextMonth.addEventListener("click", function() {

        calendarDate.setMonth(
            calendarDate.getMonth() + 1
        );

        createCalendar();

    });

}


/* 6. POMODORO TIMER */

let timerSeconds = 25 * 60;
let timerInterval = null;

const timerDisplay =
    document.getElementById("timerDisplay");

const startTimer =
    document.getElementById("startTimer");

const resetTimer =
    document.getElementById("resetTimer");

function showTimer() {

    if (!timerDisplay) return;

    const minutes =
        Math.floor(timerSeconds / 60);

    const seconds =
        timerSeconds % 60;

    timerDisplay.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");

}

if (startTimer) {

    startTimer.addEventListener("click", function() {

        if (timerInterval) {

            clearInterval(timerInterval);
            timerInterval = null;
            startTimer.textContent = "▶️ Resume Study";

            return;

        }

        if (timerSeconds <= 0) return;

        startTimer.textContent = "⏸️ Pause Study";

        timerInterval = setInterval(function() {

            timerSeconds--;

            showTimer();

            if (timerSeconds <= 0) {

                clearInterval(timerInterval);
                timerInterval = null;

                startTimer.textContent = "▶️ Start Study";

                alert("Great! Your study session is complete.");

            }

        }, 1000);

    });

}

if (resetTimer) {

    resetTimer.addEventListener("click", function() {

        clearInterval(timerInterval);

        timerInterval = null;
        timerSeconds = 25 * 60;

        showTimer();

        if (startTimer) {
            startTimer.textContent = "▶️ Start Study";
        }

    });

}


/* 7. UPCOMING DEADLINES */

function renderDeadlines() {

    const deadlineCard =
        document.querySelector(".deadline-card");

    if (!deadlineCard) return;

    let deadlineList =
        document.getElementById("deadlineList");

    if (!deadlineList) {

        deadlineList = document.createElement("div");
        deadlineList.id = "deadlineList";

        deadlineCard.appendChild(deadlineList);

    }

    deadlineList.innerHTML = "";

    const upcoming = tasks
        .filter(task => task.date && !task.completed)
        .sort((a, b) => a.date.localeCompare(b.date));

    if (upcoming.length === 0) {

        deadlineList.textContent =
            "No upcoming deadlines. Add a task with a deadline!";

        return;

    }

    upcoming.forEach(function(task) {

        const item = document.createElement("div");

        item.className = "deadline-item";

        const name = document.createElement("p");
        name.textContent = task.name;

        const date = document.createElement("time");
        date.textContent = task.date;

        item.append(name, date);

        deadlineList.appendChild(item);

    });

}


/* 9. QUICK REMINDER FEATURE */

// Load saved reminders
let reminders = JSON.parse(
    localStorage.getItem("studyFlowReminders")
) || [];

// Get HTML elements
const reminderForm =
    document.getElementById("reminderForm");

const reminderInput =
    document.getElementById("reminderInput");

const reminderList =
    document.getElementById("reminderList");

// Save reminders in browser
function saveReminders() {

    localStorage.setItem(
        "studyFlowReminders",
        JSON.stringify(reminders)
    );

}

// Display reminders
function renderReminders() {

    if (!reminderList) return;

    reminderList.innerHTML = "";

    if (reminders.length === 0) {

        reminderList.textContent =
            "No reminders yet. Add your first reminder!";

        return;
    }

    reminders.forEach(function(reminder, index) {

        const item = document.createElement("div");

        item.className = "reminder-box";

        const message = document.createElement("p");

        message.textContent = "🔔 " + reminder;

        const deleteButton =
            document.createElement("button");

        deleteButton.textContent = "✕";

        deleteButton.type = "button";

        deleteButton.addEventListener("click", function() {

            reminders.splice(index, 1);

            saveReminders();

            renderReminders();

        });

        item.append(message, deleteButton);

        reminderList.appendChild(item);

    });

}

// Add new reminder
if (reminderForm) {

    reminderForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const message = reminderInput.value.trim();

        if (message === "") return;

        reminders.push(message);

        saveReminders();

        renderReminders();

        reminderInput.value = "";

    });

}

// Show saved reminders on page load
renderReminders();
renderTasks();
updateStatistics();
drawProgress();
createCalendar();
showTimer();
renderDeadlines();
renderReminders();
/* ADVANCED STUDYFLOW SEARCH */

const searchBox = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");

const searchPages = [
    {
        name: "Dashboard",
        file: "index4.html",
        keywords: "home dashboard studyflow"
    },
    {
        name: "My Tasks",
        file: "task.html",
        keywords: "task work pending completed"
    },
    {
        name: "Assignments",
        file: "assignment.html",
        keywords: "assignment homework project submission"
    },
    {
        name: "Timetable",
        file: "timetable.html",
        keywords: "timetable schedule class routine"
    },
    {
        name: "Examinations",
        file: "Examination.html",
        keywords: "exam test paper preparation"
    },
    {
        name: "Study Notes",
        file: "studynote.html",
        keywords: "notes study revision learning"
    },
    {
        name: "Analytics",
        file: "analytics.html",
        keywords: "progress report statistics performance"
    }
];

if (searchBox && searchResults) {

    searchBox.addEventListener("input", function() {

        const query = this.value.toLowerCase().trim();

        searchResults.innerHTML = "";

        if (query === "") return;

        const matches = searchPages.filter(function(page) {

            return (
                page.name.toLowerCase().includes(query) ||
                page.keywords.includes(query)
            );

        });

        if (matches.length === 0) {

            searchResults.textContent = "No matching pages found.";

            return;
        }

        matches.forEach(function(page) {

            const link = document.createElement("a");

            link.href = page.file;
            link.textContent = "📄 " + page.name;

            link.style.display = "block";
            link.style.padding = "10px";

            searchResults.appendChild(link);

        });

    });

}
/* 11. DARK AND LIGHT THEME */

const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {

    let savedTheme = localStorage.getItem("studyFlowTheme") || "light";

    function applyTheme() {

        document.body.classList.toggle(
            "dark-mode",
            savedTheme === "dark"
        );

        themeToggle.textContent =
            savedTheme === "dark" ? "🌙" : "☀️";

    }

    applyTheme();

    themeToggle.addEventListener("click", function() {

        savedTheme =
            savedTheme === "light" ? "dark" : "light";

        localStorage.setItem("studyFlowTheme", savedTheme);

        applyTheme();

    });

}


/* 12. NOTIFICATION PANEL */

const notificationButton =
    document.getElementById("notificationButton");

const notificationPanel =
    document.getElementById("notificationPanel");

if (notificationButton && notificationPanel) {

    notificationButton.addEventListener("click", function() {

        notificationPanel.hidden =
            !notificationPanel.hidden;

    });

}
const currentUser = JSON.parse(
    localStorage.getItem("studyFlowCurrentUser")
);

const welcomeUser = document.getElementById("welcomeUser");
const logoutButton = document.getElementById("logoutButton");

if (currentUser && welcomeUser) {
    welcomeUser.textContent = "Welcome, " + currentUser.name;
}

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        localStorage.removeItem("studyFlowCurrentUser");
        window.location.href = "login.html";
    });
}
/* PROFILE MENU */

const profileButton =
    document.getElementById("profileButton");

const profileDropdown =
    document.getElementById("profileDropdown");

const profileLogout =
    document.getElementById("profileLogout");

if (profileButton && profileDropdown) {

    profileButton.addEventListener("click", function() {

        profileDropdown.hidden = !profileDropdown.hidden;

    });

    document.addEventListener("click", function(event) {

        if (!event.target.closest(".profile-menu")) {
            profileDropdown.hidden = true;
        }

    });

}

// LOGOUT
if (profileLogout) {

    profileLogout.addEventListener("click", function() {

        const confirmLogout = confirm(
            "Are you sure you want to logout?"
        );

        if (confirmLogout) {
            window.location.href = "login.html";
        }

    });

}
const studyToolsBtn = document.getElementById("studyToolsBtn");
const studyToolsMenu = document.getElementById("studyToolsMenu");

if (studyToolsBtn && studyToolsMenu) {
    studyToolsBtn.addEventListener("click", function () {
        studyToolsMenu.classList.toggle("show");
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".nav-dropdown")) {
            studyToolsMenu.classList.remove("show");
        }
    });
}
/* ==================================
   13. ASSIGNMENT MANAGEMENT
================================== */

const assignmentForm = document.getElementById("assignmentForm");

if (assignmentForm) {

    assignmentForm.addEventListener("submit", async function(event) {
alert("Form event is working!");
        event.preventDefault();

        const title = document.getElementById("assignmentTitle").value.trim();
        const subject = document.getElementById("assignmentSubject").value.trim();
        const date = document.getElementById("assignmentDate").value;

        try {

            const response = await fetch("/api/assignments", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title,
                    details: subject,
                    date: date,
                    status: "Pending"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.error || "Assignment could not be saved.");
                return;
            }

            alert("Assignment saved successfully in database!");

            assignmentForm.reset();
            loadAssignments();

        } catch (error) {

            console.error("Assignment Error:", error);
            alert("Error: " + error.message);

        }

    });

}
alert("Assignment script loaded!");
/* LOAD ASSIGNMENTS FROM DATABASE */

async function loadAssignments() {

    const assignmentList = document.getElementById("assignmentList");

    if (!assignmentList) return;

    try {

        const response = await fetch("/api/assignments",
            {
                method: "Get",
                credentials:"same-origin"
            } );

        if (!response.ok) {
           const errorData = await
           response.json();
          alert("Assignment Load Error: " +
          (errorData.error || response.status));
            return;
        }

        const assignments = await response.json();
        updateAssignmentCounts(assignments);

        assignmentList.innerHTML = "";

        if (assignments.length === 0) {
            assignmentList.innerHTML = "<p>No assignments added yet.</p>";
            return;
        }

        assignments.forEach(function(assignment) {

            const item = document.createElement("div");

            item.className = "deadline-item";

            item.innerHTML = `
    <h3>${assignment.title}</h3>
    <p>Subject: ${assignment.details || "Not specified"}</p>
    <p>Due Date: ${assignment.date || "Not specified"}</p>
    <p>Status: ${assignment.status || "Pending"}</p>

    <button class="completeAssignment" data-id="${assignment.id}">
        Complete
    </button>

    <button class="editAssignment" data-id="${assignment.id}">
        Edit
    </button>

    <button class="deleteAssignment" data-id="${assignment.id}">
        Delete
    </button>
`;

            assignmentList.appendChild(item);

        });

    } catch (error) {

        console.error("Load Assignment Error:", error);
        assignmentList.innerHTML = "<p>Server connection failed.</p>";

    }
}

loadAssignments();
/* ASSIGNMENT BUTTON ACTIONS */

const assignmentListContainer = document.getElementById("assignmentList");

if (assignmentListContainer) {

    assignmentListContainer.addEventListener("click", async function(event) {

        const button = event.target;

        const assignmentId = button.dataset.id;

        if (!assignmentId) return;

        const assignmentCard = button.closest(".deadline-item");

        const titleElement = assignmentCard.querySelector("h3");
        const paragraphs = assignmentCard.querySelectorAll("p");

        const title = titleElement.textContent;
        const details = paragraphs[0].textContent.replace("Subject: ", "");
        const date = paragraphs[1].textContent.replace("Due Date: ", "");
        const status = paragraphs[2].textContent.replace("Status: ", "");

        // COMPLETE ASSIGNMENT
        if (button.classList.contains("completeAssignment")) {

            const response = await fetch(`/api/assignments/${assignmentId}`, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title,
                    details: details,
                    date: date,
                    status: "Completed"
                })
            });

            if (response.ok) {
                alert("Assignment completed!");
                loadAssignments();
            }
        }

        // DELETE ASSIGNMENT
        if (button.classList.contains("deleteAssignment")) {

            if (!confirm("Are you sure you want to delete this assignment?")) {
                return;
            }

            const response = await fetch(`/api/assignments/${assignmentId}`, {
                method: "DELETE",
                credentials: "same-origin"
            });

            if (response.ok) {
                alert("Assignment deleted!");
                loadAssignments();
            }
        }

        // EDIT ASSIGNMENT
        if (button.classList.contains("editAssignment")) {

            const newTitle = prompt("Enter new assignment title:", title);

            if (newTitle === null || newTitle.trim() === "") return;

            const response = await fetch(`/api/assignments/${assignmentId}`, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: newTitle.trim(),
                    details: details,
                    date: date,
                    status: status
                })
            });

            if (response.ok) {
                alert("Assignment updated!");
                loadAssignments();
            }
        }

    });

}
/* DYNAMIC ASSIGNMENT STATUS */

function updateAssignmentCounts(assignments) {

    let completed = 0;
    let pending = 0;
    let overdue = 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    assignments.forEach(function(assignment) {

        if (assignment.status === "Completed") {
            completed++;
        }
        else if (assignment.date) {

            const dueDate = new Date(assignment.date + "T00:00:00");

            if (dueDate < today) {
                overdue++;
            } else {
                pending++;
            }

        }
        else {
            pending++;
        }

    });

    document.getElementById("completedCount").textContent = completed;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("overdueCount").textContent = overdue;
}
/* LOAD TASKS FROM PYTHON DATABASE */

async function loadTasksFromDatabase() {

    try {

        const response = await fetch("/api/tasks", {
            method: "GET",
            credentials: "same-origin"
        });

        if (!response.ok) {
            const data = await response.json();
            console.log("Task loading:", data.error);
            return;
        }

        const databaseTasks = await response.json();

        databaseTasks.forEach(function(dbTask) {

            const alreadyExists = tasks.some(
                task => task.databaseId === dbTask.id
            );

            if (alreadyExists) return;

            tasks.push({
                databaseId: dbTask.id,
                name: dbTask.title,
                subject: dbTask.details || "",
                date: dbTask.date || "",
                time: "",
                completed: dbTask.status === "Completed",
                completedAt: null
            });

        });

        saveTasks();
        renderTasks();
        updateStatistics();
        renderDeadlines();
        drawProgress();

    } catch (error) {

        console.error("Database Task Loading Error:", error);

    }

}

loadTasksFromDatabase();
/* =====================================
   TIMETABLE - PYTHON DATABASE INTEGRATION
===================================== */

(function () {

    const timetableForm = document.getElementById("timetableForm");
    const timetableList = document.getElementById("timetableList");

    if (!timetableForm || !timetableList) return;

    // LOAD TIMETABLE FROM DATABASE
    async function loadTimetable() {
        try {
            const response = await fetch("/api/timetable", {
                method: "GET",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Please login first or check server.");
            }

            const records = await response.json();

            timetableList.innerHTML = "";

            records.forEach(function (record) {

                const row = document.createElement("tr");

                const dayCell = document.createElement("td");
                dayCell.textContent = record.date || "";

                const subjectCell = document.createElement("td");
                subjectCell.textContent = record.title || "";

                const timeCell = document.createElement("td");
                const timeMatch = (record.details || "").match(/Time:\s*(.+)/);
                timeCell.textContent = timeMatch ? timeMatch[1] : "";

                const actionCell = document.createElement("td");

                const editButton = document.createElement("button");
                editButton.textContent = "Edit";

                const deleteButton = document.createElement("button");
                deleteButton.textContent = "Delete";

                editButton.addEventListener("click", async function () {

                    const newSubject = prompt(
                        "Enter new subject:",
                        record.title
                    );

                    if (!newSubject || !newSubject.trim()) return;

                    const newTime = prompt(
                        "Enter new study time:",
                        timeCell.textContent
                    );

                    if (!newTime || !newTime.trim()) return;

                    await updateTimetable(
                        record.id,
                        record.date,
                        newSubject.trim(),
                        newTime.trim()
                    );
                });

                deleteButton.addEventListener("click", async function () {

                    if (!confirm("Delete this timetable entry?")) return;

                    try {
                        const deleteResponse = await fetch(
                            "/api/timetable/" + record.id,
                            {
                                method: "DELETE",
                                credentials: "same-origin"
                            }
                        );

                        if (!deleteResponse.ok) {
                            throw new Error("Delete failed");
                        }

                        loadTimetable();

                    } catch (error) {
                        alert(error.message);
                    }
                });

                actionCell.append(editButton, deleteButton);

                row.append(
                    dayCell,
                    subjectCell,
                    timeCell,
                    actionCell
                );

                timetableList.appendChild(row);
            });

        } catch (error) {
            console.error("Timetable Loading Error:", error);
            document.getElementById("timetableMessage").textContent =
                error.message;
        }
    }

    // ADD TIMETABLE ENTRY
    timetableForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const day = document.getElementById("timetableDay").value;
        const subject = document.getElementById("timetableSubject").value.trim();
        const time = document.getElementById("timetableTime").value;

        try {
            const response = await fetch("/api/timetable", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: subject,
                    details: "Day: " + day + " | Time: " + time,
                    date: day,
                    status: "Scheduled"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not save timetable.");
            }

            timetableForm.reset();

            document.getElementById("timetableMessage").textContent =
                "Timetable saved successfully!";

            loadTimetable();

        } catch (error) {
            alert(error.message);
        }
    });

    // UPDATE TIMETABLE ENTRY
    async function updateTimetable(id, day, subject, time) {

        try {
            const response = await fetch("/api/timetable/" + id, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: subject,
                    details: "Day: " + day + " | Time: " + time,
                    date: day,
                    status: "Scheduled"
                })
            });

            if (!response.ok) {
                throw new Error("Could not update timetable.");
            }

            loadTimetable();

        } catch (error) {
            alert(error.message);
        }
    }

    // INITIAL LOAD
    loadTimetable();

})();
/* =====================================
   STUDY NOTES - PYTHON DATABASE
===================================== */

(function () {

    const notesForm = document.getElementById("notesForm");
    const notesList = document.getElementById("notesList");

    if (!notesForm || !notesList) return;

    // LOAD NOTES FROM DATABASE
    async function loadNotes() {

        try {
            const response = await fetch("/api/notes", {
                method: "GET",
                credentials: "same-origin"
            });

            if (!response.ok) {
                throw new Error("Please login first or check server.");
            }

            const notes = await response.json();

            notesList.innerHTML = "";

            if (notes.length === 0) {
                notesList.textContent = "No study notes added yet.";
                return;
            }

            notes.forEach(function (note) {

                let subject = "";
                let content = "";

                try {
                    const savedDetails = JSON.parse(note.details || "{}");
                    subject = savedDetails.subject || "";
                    content = savedDetails.content || "";
                } catch (error) {
                    content = note.details || "";
                }

                const card = document.createElement("div");
                card.className = "deadline-item";

                const noteInfo = document.createElement("div");

                const title = document.createElement("h3");
                title.textContent = note.title;

                const subjectText = document.createElement("p");
                subjectText.textContent = "Subject: " + subject;

                const contentText = document.createElement("p");
                contentText.textContent = content;

                const dateText = document.createElement("small");
                dateText.textContent = "Date: " + (note.date || "");

                noteInfo.append(
                    title,
                    subjectText,
                    contentText,
                    dateText
                );

                const editButton = document.createElement("button");
                editButton.textContent = "Edit";

                const deleteButton = document.createElement("button");
                deleteButton.textContent = "Delete";

                editButton.addEventListener("click", async function () {

                    const newTitle = prompt("Enter note title:", note.title);
                    if (!newTitle || !newTitle.trim()) return;

                    const newSubject = prompt("Enter subject:", subject);
                    if (!newSubject || !newSubject.trim()) return;

                    const newContent = prompt("Enter note details:", content);
                    if (!newContent || !newContent.trim()) return;

                    await updateNote(
                        note.id,
                        newTitle.trim(),
                        newSubject.trim(),
                        newContent.trim(),
                        note.date
                    );
                });

                deleteButton.addEventListener("click", async function () {

                    if (!confirm("Are you sure you want to delete this note?")) {
                        return;
                    }

                    try {
                        const deleteResponse = await fetch(
                            "/api/notes/" + note.id,
                            {
                                method: "DELETE",
                                credentials: "same-origin"
                            }
                        );

                        if (!deleteResponse.ok) {
                            throw new Error("Could not delete note.");
                        }

                        loadNotes();

                    } catch (error) {
                        alert(error.message);
                    }
                });

                const actions = document.createElement("div");
                actions.append(editButton, deleteButton);

                card.append(noteInfo, actions);
                notesList.appendChild(card);

            });

        } catch (error) {
            console.error("Notes Loading Error:", error);

            const message = document.getElementById("notesMessage");
            message.textContent = error.message;
        }
    }

    // ADD NEW NOTE
    notesForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        const title = document.getElementById("noteTitle").value.trim();
        const subject = document.getElementById("noteSubject").value.trim();
        const content = document.getElementById("noteContent").value.trim();

        const today = new Date().toISOString().split("T")[0];

        try {
            const response = await fetch("/api/notes", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title,
                    details: JSON.stringify({
                        subject: subject,
                        content: content
                    }),
                    date: today,
                    status: "Saved"
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not save note.");
            }

            notesForm.reset();

            document.getElementById("notesMessage").textContent =
                "Study note saved successfully!";

            loadNotes();

        } catch (error) {
            alert(error.message);
        }
    });

    // UPDATE NOTE
    async function updateNote(id, title, subject, content, date) {

        try {
            const response = await fetch("/api/notes/" + id, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title,
                    details: JSON.stringify({
                        subject: subject,
                        content: content
                    }),
                    date: date,
                    status: "Saved"
                })
            });

            if (!response.ok) {
                throw new Error("Could not update note.");
            }

            loadNotes();

        } catch (error) {
            alert(error.message);
        }
    }

    // INITIAL LOAD
    loadNotes();

})();

/* =====================================
   STUDYSPRINT - SMART STUDY PLANNER
===================================== */

// 1. DATA STORAGE

let sessions = JSON.parse(localStorage.getItem("studySessions")) || [];
let weeklyGoal = Number(localStorage.getItem("weeklyGoal")) || 12;
let subjectChart = null;
let editingId = null;


// 2. SAVE DATA

function saveData() {
    localStorage.setItem("studySessions", JSON.stringify(sessions));
    localStorage.setItem("weeklyGoal", weeklyGoal);
}


// 3. DATE FUNCTIONS

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function getLastSevenDays() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 6);

    return sessions.filter(session => {
        const date = new Date(session.date + "T00:00:00");

        return date >= startDate && date <= today;
    });
}


// 4. SAFE HTML

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 5. PAGE NAVIGATION

function navigateTo(pageName) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const page = document.getElementById(pageName);

    if (page) {
        page.classList.add("active");
    }

    const link = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
    );

    if (link) {
        link.classList.add("active");
    }

    const heading = document.querySelector(".topbar h1");

    if (heading && page) {
        heading.textContent =
            pageName.charAt(0).toUpperCase() + pageName.slice(1);
    }
}


// NAVIGATION EVENTS

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });

});


document.querySelectorAll("[data-navigate]").forEach(button => {

    button.addEventListener("click", () => {
        navigateTo(button.dataset.navigate);
    });

});


document.getElementById("quick-add").addEventListener("click", () => {
    navigateTo("logger");
});


// 6. STUDY LOGGER

function renderLogger() {

    const container = document.getElementById("logger-content");

    container.innerHTML = `

        <div class="content-card">

            <h3>${editingId ? "Edit Study Session" : "Add Study Session"}</h3>

            <p>Record your learning progress.</p>

            <form id="study-form">

                <label>Date</label>
                <input type="date" id="study-date"
                    value="${getToday()}" required>

                <label>Subject</label>
                <input type="text" id="study-subject"
                    placeholder="e.g. Mathematics" required>

                <label>Topic (optional)</label>
                <input type="text" id="study-topic"
                    placeholder="e.g. Trigonometry">

                <label>Minutes Studied</label>
                <input type="number" id="study-minutes"
                    min="1" step="1" placeholder="e.g. 60" required>

                <label>Confidence Level</label>

                <select id="study-confidence" required>
                    <option value="">Select confidence</option>
                    <option value="1">1 - Very Low</option>
                    <option value="2">2 - Low</option>
                    <option value="3">3 - Average</option>
                    <option value="4">4 - Good</option>
                    <option value="5">5 - Excellent</option>
                </select>

                <button type="submit" class="primary-button">
                    ${editingId ? "Update Session" : "Save Session"}
                </button>

                ${editingId ? `
                    <button type="button" id="cancel-edit">
                        Cancel
                    </button>
                ` : ""}

            </form>

            <p id="form-message"></p>

        </div>
    `;

    document.getElementById("study-form").addEventListener(
        "submit",
        saveSession
    );

    if (editingId) {

        const session = sessions.find(item => item.id === editingId);

        document.getElementById("study-date").value = session.date;
        document.getElementById("study-subject").value = session.subject;
        document.getElementById("study-topic").value = session.topic;
        document.getElementById("study-minutes").value = session.minutes;
        document.getElementById("study-confidence").value = session.confidence;

        document.getElementById("cancel-edit").addEventListener("click", () => {
            editingId = null;
            renderLogger();
        });

    }
}


// 7. SAVE SESSION

function saveSession(event) {

    event.preventDefault();

    const message = document.getElementById("form-message");

    const date = document.getElementById("study-date").value;
    const subject = document.getElementById("study-subject").value.trim();
    const topic = document.getElementById("study-topic").value.trim();

    const minutes = Number(
        document.getElementById("study-minutes").value
    );

    const confidence = Number(
        document.getElementById("study-confidence").value
    );

    // Required field validation
    if (!date || !subject || !minutes || !confidence) {
        message.textContent = "Please complete all required fields.";
        return;
    }

    // Date validation
    const dateParts = date.split("-").map(Number);

const year = dateParts[0];
const month = dateParts[1];
const day = dateParts[2];

const parsedDate = new Date(year, month - 1, day);

if (
    !date ||
    dateParts.length !== 3 ||
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day ||
    date > getToday()
) {
    message.textContent = "Please enter a valid date.";
    return;
}   

    // Minutes validation
    if (!Number.isInteger(minutes) || minutes <= 0) {
        message.textContent = "Enter positive whole minutes.";
        return;
    }

    // Confidence validation
    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
        message.textContent = "Confidence must be between 1 and 5.";
        return;
    }

    // Create session record
    const record = {
        id: editingId || Date.now(),
        date,
        subject,
        topic,
        minutes,
        confidence
    };

    // Save or update
    if (editingId) {

        const index = sessions.findIndex(item => item.id === editingId);

        if (index !== -1) {
            sessions[index] = record;
        }

        editingId = null;

    } else {

        sessions.push(record);

    }

    // Save data
    saveData();

    message.textContent = "Session saved successfully!";

    refreshApp();
    renderLogger();
}



function renderHistory() {

    const container = document.getElementById("history-content");

    // Create the layout only once
    if (!document.getElementById("history-search")) {

        container.innerHTML = `
            <div class="content-card">

                <input
                    type="search"
                    id="history-search"
                    placeholder="Search subject, topic or date..."
                >

                <select id="history-sort">
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="subject">Subject A-Z</option>
                    <option value="duration">Longest Sessions</option>
                    <option value="confidence">Highest Confidence</option>
                </select>

                <div id="history-list"></div>

            </div>
        `;

        document.getElementById("history-search").addEventListener(
            "input",
            renderHistoryResults
        );

        document.getElementById("history-sort").addEventListener(
            "change",
            renderHistoryResults
        );
    }

    renderHistoryResults();
}

function renderHistoryResults() {

    const searchInput = document.getElementById("history-search");
    const sortSelect = document.getElementById("history-sort");
    const historyList = document.getElementById("history-list");

    if (!searchInput || !sortSelect || !historyList) return;

    const search = searchInput.value.toLowerCase();
    const sortBy = sortSelect.value;

    let filteredSessions = [...sessions].filter(session => {

        return (
            (session.subject || "").toLowerCase().includes(search) ||
            (session.topic || "").toLowerCase().includes(search) ||
            (session.date || "").includes(search)
        );

    });

    // Sorting
    if (sortBy === "newest") {
        filteredSessions.sort((a, b) => b.date.localeCompare(a.date));
    }

    else if (sortBy === "oldest") {
        filteredSessions.sort((a, b) => a.date.localeCompare(b.date));
    }

    else if (sortBy === "subject") {
        filteredSessions.sort((a, b) =>
            a.subject.localeCompare(b.subject)
        );
    }

    else if (sortBy === "duration") {
        filteredSessions.sort((a, b) => b.minutes - a.minutes);
    }

    else if (sortBy === "confidence") {
        filteredSessions.sort((a, b) => b.confidence - a.confidence);
    }

    let html = "";

    if (filteredSessions.length === 0) {

        html = `<p class="empty-message">No study sessions found.</p>`;

    } else {

        filteredSessions.forEach(session => {

            html += `
                <div class="history-item">

                    <div>
                        <h3>${escapeHTML(session.subject)}</h3>

                        <p>${escapeHTML(session.topic || "General study")}</p>

                        <p>${escapeHTML(session.date)}</p>

                        <p>
                            ${session.minutes} minutes |
                            Confidence: ${session.confidence}/5
                        </p>
                    </div>

                    <div>
                        <button class="text-button"
                            onclick="editSession(${session.id})">
                            Edit
                        </button>

                        <button class="text-button"
                            onclick="deleteSession(${session.id})">
                            Delete
                        </button>
                    </div>

                </div>
            `;

        });

    }

    historyList.innerHTML = html;
}



// 9. EDIT SESSION

function editSession(id) {

    editingId = id;

    navigateTo("logger");

    renderLogger();

}


// 10. DELETE SESSION

function deleteSession(id) {

    if (!confirm("Are you sure you want to delete this session?")) {
        return;
    }

    sessions = sessions.filter(session => session.id !== id);

    saveData();
    refreshApp();

}


// 11. DASHBOARD

function updateDashboard() {

    const weeklySessions = getLastSevenDays();

    const totalMinutes = weeklySessions.reduce(
        (total, session) => total + session.minutes,
        0
    );

    const totalHours = totalMinutes / 60;

    const percentage = Math.min(
        (totalHours / weeklyGoal) * 100,
        100
    );

    const activeDays = new Set(
        weeklySessions.map(session => session.date)
    ).size;

    document.getElementById("total-hours").textContent =
        totalHours.toFixed(1) + "h";

    document.getElementById("goal-progress").textContent =
        Math.round(percentage) + "%";

    document.getElementById("goal-detail").textContent =
        `${totalHours.toFixed(1)} / ${weeklyGoal} hours`;

    document.getElementById("active-days").textContent = activeDays;

    document.getElementById("progress-percentage").textContent =
        Math.round(percentage) + "%";

    document.getElementById("progress-bar").style.width =
        percentage + "%";

    const remaining = Math.max(weeklyGoal - totalHours, 0);

    document.getElementById("remaining-goal").textContent =
        remaining > 0
            ? `${remaining.toFixed(1)} hours remaining to reach your goal.`
            : "Weekly goal achieved! Great work!";

    updateWeakSubject(weeklySessions);
    updateChart(weeklySessions);
    updateAlerts(weeklySessions);
    updateRecentSessions();

}


// 12. WEAKEST SUBJECT

function updateWeakSubject(weeklySessions) {

    const subjects = {};

    weeklySessions.forEach(session => {

        if (!subjects[session.subject]) {
            subjects[session.subject] = {
                total: 0,
                count: 0
            };
        }

        subjects[session.subject].total += session.confidence;
        subjects[session.subject].count++;

    });

    let weakest = "--";
    let lowestAverage = Infinity;

    for (const subject in subjects) {

        const average =
            subjects[subject].total / subjects[subject].count;

        if (average < lowestAverage) {
            lowestAverage = average;
            weakest = subject;
        }

    }

    document.getElementById("weak-subject").textContent = weakest;

}


// 13. SUBJECT CHART

function updateChart(weeklySessions) {

    const subjectTotals = {};

    weeklySessions.forEach(session => {

        subjectTotals[session.subject] =
            (subjectTotals[session.subject] || 0) + session.minutes;

    });

    const labels = Object.keys(subjectTotals);

    const values = Object.values(subjectTotals).map(
        minutes => Number((minutes / 60).toFixed(2))
    );

    const canvas = document.getElementById("subject-chart");

    if (!canvas || typeof Chart === "undefined") return;

    if (subjectChart) {
        subjectChart.destroy();
    }

    subjectChart = new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: labels,

            datasets: [{

                data: values,

                backgroundColor: [
                    "#8B5CF6",
                    "#38BDF8",
                    "#34D399",
                    "#FB7185",
                    "#FBBF24",
                    "#818CF8"
                ],

                borderWidth: 0

            }]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            plugins: {

                legend: {
                    labels: {
                        color: "#F8FAFC"
                    }
                }

            }

        }

    });

}


// 14. SMART ALERTS

function updateAlerts(weeklySessions) {

    const alerts = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const scienceSessions = sessions.filter(session =>
        session.subject.toLowerCase() === "science"
    );

    const latestScience = scienceSessions
        .map(session => new Date(session.date + "T00:00:00"))
        .sort((a, b) => b - a)[0];

    if (!latestScience) {

        alerts.push(
            "You haven't studied Science yet. Time to revise it!"
        );

    } else {

        const difference = Math.floor(
            (today - latestScience) / (1000 * 60 * 60 * 24)
        );

        if (difference >= 3) {

            alerts.push(
                `You haven't studied Science for ${difference} days. Time to revise it!`
            );

        }

    }

    const totalMinutes = weeklySessions.reduce(
        (total, session) => total + session.minutes,
        0
    );

    const remaining = Math.max(
        weeklyGoal * 60 - totalMinutes,
        0
    );

    if (remaining > 0) {

        alerts.push(
            `You're ${(remaining / 60).toFixed(1)} hours short of this week's target.`
        );

    } else {

        alerts.push("You've achieved your weekly study target!");

    }

    document.getElementById("smart-alerts").innerHTML =
        alerts.map(alert => `
            <p class="alert-item">${escapeHTML(alert)}</p>
        `).join("");

}


// 15. RECENT SESSIONS

function updateRecentSessions() {

    const container = document.getElementById("recent-sessions");

    const recent = [...sessions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    if (recent.length === 0) {

        container.innerHTML =
            `<p class="empty-message">No study sessions recorded yet.</p>`;

        return;

    }

    container.innerHTML = recent.map(session => `

        <div class="history-item">

            <div>
                <h3>${escapeHTML(session.subject)}</h3>
                <p>${escapeHTML(session.date)}</p>
            </div>

            <p>${session.minutes} min</p>

        </div>

    `).join("");

}


// 16. GOALS PAGE

function renderGoals() {

    const container = document.getElementById("goals");

    container.innerHTML = `

        <h2>Weekly Study Goals</h2>

        <p>Set your weekly study target.</p>

        <div class="content-card">

            <label>Weekly target (hours)</label>

            <input type="number" id="goal-input"
                min="1" max="168" value="${weeklyGoal}">

            <button class="primary-button" id="save-goal">
                Save Goal
            </button>

            <p id="goal-message"></p>

        </div>

        <h2>Reset Controls</h2>

        <p>Manage your StudySprint data.</p>

        <div class="content-card">

            <h3>Reset Everything Except History</h3>

            <p>
                Resets your weekly goal to 12 hours
                while preserving all your lifetime study sessions.
            </p>

            <button class="primary-button" id="reset-except-history">
                Reset Except History
            </button>

        </div>

        <div class="content-card">

            <h3>Delete Everything</h3>

            <p>
                Permanently deletes all study sessions
                and resets your weekly goal.
            </p>

            <button class="danger-button" id="reset-everything">
                Delete Everything
            </button>

        </div>

    `;

    // SAVE WEEKLY GOAL

    document.getElementById("save-goal").addEventListener("click", () => {

        const value = Number(
            document.getElementById("goal-input").value
        );

        if (!Number.isInteger(value) || value < 1 || value > 168) {

            document.getElementById("goal-message").textContent =
                "Enter a whole number between 1 and 168.";

            return;
        }

        weeklyGoal = value;

        saveData();
        refreshApp();

        document.getElementById("goal-message").textContent =
            "Weekly goal updated successfully!";

    });


    // RESET EVERYTHING EXCEPT HISTORY

    document.getElementById("reset-except-history").addEventListener("click", () => {

        const confirmReset = confirm(
            "Reset your weekly goal to 12 hours? Your lifetime study history will be preserved."
        );

        if (!confirmReset) return;

        weeklyGoal = 12;
        editingId = null;

        saveData();

        renderLogger();
        refreshApp();
        renderGoals();

        alert("Your settings have been reset. Study history preserved!");

    });


    // DELETE EVERYTHING

    document.getElementById("reset-everything").addEventListener("click", () => {

        const confirmReset = confirm(
            "WARNING: This will permanently delete ALL your study sessions and reset your weekly goal. Continue?"
        );

        if (!confirmReset) return;

        sessions = [];
        weeklyGoal = 12;
        editingId = null;

        saveData();

        renderLogger();
        refreshApp();
        renderGoals();

        alert("StudySprint has been completely reset!");

    });

}


// 17. ANALYTICS PAGE

function renderAnalytics() {

    const container = document.getElementById("analytics");

    const subjectTotals = {};

    sessions.forEach(session => {

        subjectTotals[session.subject] =
            (subjectTotals[session.subject] || 0) + session.minutes;

    });

    let html = `
        <h2>Subject Analytics</h2>

        <p>Understand your study patterns.</p>

        <div class="content-card">
    `;

    if (Object.keys(subjectTotals).length === 0) {

        html += `<p>No study data available yet.</p>`;

    } else {

        for (const subject in subjectTotals) {

            html += `
                <p>
                    <strong>${escapeHTML(subject)}</strong>:
                    ${(subjectTotals[subject] / 60).toFixed(2)} hours
                </p>
            `;

        }

    }

    html += `</div>`;

    container.innerHTML = html;

}


// 18. REFRESH APPLICATION

function refreshApp() {

    updateDashboard();
    renderHistory();
    renderAnalytics();

}


// 19. INITIALISE APPLICATION

function initApp() {

    renderLogger();
    renderGoals();
    refreshApp();

}


// START APPLICATION

initApp();




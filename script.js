// CEC Event Hub – Let's Not Miss Anything
// Multi-admin (departments), priority sorting, auto-assigning, notifications.

/* ---------- Helpers: storage ---------- */

function getUsers() {
    return JSON.parse(localStorage.getItem("users") || "[]");
}

function setUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem("currentUser") || "null");
}

function setCurrentUser(user) {
    if (user) localStorage.setItem("currentUser", JSON.stringify(user));
    else localStorage.removeItem("currentUser");
}

function getEvents() {
    return JSON.parse(localStorage.getItem("events") || "[]");
}

function setEvents(events) {
    localStorage.setItem("events", JSON.stringify(events));
}

function getAnnouncements() {
    return JSON.parse(localStorage.getItem("announcements") || "[]");
}

function setAnnouncements(list) {
    localStorage.setItem("announcements", JSON.stringify(list));
}

function getRegistrations() {
    return JSON.parse(localStorage.getItem("registrations") || "[]");
}

function setRegistrations(list) {
    localStorage.setItem("registrations", JSON.stringify(list));
}

// notifications: {id,user,role,message,createdAt,read}
function getNotifications() {
    return JSON.parse(localStorage.getItem("notifications") || "[]");
}

function setNotifications(list) {
    localStorage.setItem("notifications", JSON.stringify(list));
}

/* ---------- Toast UI ---------- */

function ensureToastContainer() {
    let c = document.querySelector(".toast-container");
    if (!c) {
        c = document.createElement("div");
        c.className = "toast-container";
        document.body.appendChild(c);
    }
    return c;
}

function showToast(message, type = "success") {
    const container = ensureToastContainer();
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-dot"></span>
        <span>${message}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 300);
    }, 2200);
}

/* ---------- Button Ripple ---------- */

function setupButtonRipples() {
    document.querySelectorAll(".btn-primary, .btn-secondary").forEach(btn => {
        btn.addEventListener("click", function (e) {
            const rect = this.getBoundingClientRect();
            const ripple = document.createElement("span");
            const size = Math.max(rect.width, rect.height);
            ripple.className = "ripple";
            ripple.style.width = ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
            this.appendChild(ripple);
            setTimeout(() => ripple.remove(), 650);
        });
    });
}

/* ---------- Notifications Logic ---------- */

function addNotification({ user, role, message }) {
    const list = getNotifications();
    list.unshift({
        id: "nt_" + Date.now() + "_" + Math.random().toString(36).slice(2),
        user,       // username, or "*" for broadcast
        role,       // "admin", "student", "any"
        message,
        createdAt: new Date().toISOString(),
        read: false
    });
    setNotifications(list);

    const current = getCurrentUser();
    if (
        current &&
        (user === "*" || user === current.username) &&
        (role === "any" || role === current.role)
    ) {
        updateNotifBadge();
        showToast(message);
    }
}

function getUserNotifications(user) {
    if (!user) return [];
    const list = getNotifications();
    return list.filter(
        n =>
            (n.user === "*" || n.user === user.username) &&
            (n.role === "any" || n.role === user.role)
    );
}

function markNotificationsReadForUser(user) {
    if (!user) return;
    let list = getNotifications();
    let changed = false;
    list = list.map(n => {
        if (
            (n.user === "*" || n.user === user.username) &&
            (n.role === "any" || n.role === user.role) &&
            !n.read
        ) {
            changed = true;
            return { ...n, read: true };
        }
        return n;
    });
    if (changed) setNotifications(list);
}

function updateNotifBadge() {
    const badge = document.getElementById("notifBadge");
    const user = getCurrentUser();
    if (!badge || !user) return;
    const notifs = getUserNotifications(user);
    const unread = notifs.filter(n => !n.read).length;
    if (unread > 0) {
        badge.style.display = "flex";
        badge.textContent = unread > 9 ? "9+" : unread;
    } else {
        badge.style.display = "none";
    }
}

function openNotifCenter() {
    const modal = document.getElementById("notifModal");
    const listDiv = document.getElementById("notifList");
    const user = getCurrentUser();
    if (!modal || !listDiv) return;

    const notifs = getUserNotifications(user);
    if (notifs.length === 0) {
        listDiv.innerHTML = `<p class="muted small">No notifications yet.</p>`;
    } else {
        listDiv.innerHTML = notifs
            .map(n => {
                const d = new Date(n.createdAt);
                return `
                    <div class="notif-item">
                        <div>${n.message}</div>
                        <div class="notif-item-time">${d.toLocaleString()}</div>
                    </div>
                `;
            })
            .join("");
    }

    modal.classList.add("show");
    markNotificationsReadForUser(user);
    updateNotifBadge();
}

function closeNotifCenter() {
    const modal = document.getElementById("notifModal");
    if (modal) modal.classList.remove("show");
}

function setupNotificationUI() {
    const bell = document.getElementById("notifBell");
    if (bell) {
        bell.addEventListener("click", openNotifCenter);
        updateNotifBadge();
    }
}

/* ---------- Auth: Login / Signup / Logout ---------- */

function signup() {
    const username = document.getElementById("newUser")?.value?.trim();
    const password = document.getElementById("newPass")?.value?.trim();
    const email = document.getElementById("newEmail")?.value?.trim();
    const phone = document.getElementById("newPhone")?.value?.trim();
    const role = document.getElementById("newRole")?.value || "student";
    const department = document.getElementById("department")?.value || "";

    if (!username || !password || !email || !phone) {
        showToast("Please fill in all fields.", "error");
        return;
    }

    if (role === "admin" && !department) {
        showToast("Admins must choose a department.", "error");
        return;
    }

    let users = getUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
        showToast("Username already exists.", "error");
        return;
    }

    users.push({ username, password, email, phone, role, department });
    setUsers(users);

    showToast("Account created! You can login now.");
    setTimeout(() => {
        window.location.href = "index.html";
    }, 800);
}

function login() {
    const username = document.getElementById("loginUser")?.value?.trim();
    const password = document.getElementById("loginPass")?.value?.trim();
    const role = document.getElementById("role")?.value || "student";

    if (!username || !password) {
        showToast("Enter username and password.", "error");
        return;
    }

    const users = getUsers();
    const user = users.find(
        u =>
            u.username.toLowerCase() === username.toLowerCase() &&
            u.password === password &&
            u.role === role
    );

    if (!user) {
        showToast("Invalid credentials or role.", "error");
        return;
    }

    setCurrentUser(user);
    showToast(`Welcome, ${user.username}!`);

    setTimeout(() => {
        if (user.role === "admin") {
            window.location.href = "admin.html";
        } else {
            window.location.href = "student.html";
        }
    }, 700);
}

function logout() {
    setCurrentUser(null);
    showToast("Logged out.");
    setTimeout(() => {
        window.location.href = "index.html";
    }, 600);
}

/* ---------- Announcements ---------- */

function addAnnouncement() {
    const textarea = document.getElementById("announcementText");
    if (!textarea) return;

    const text = textarea.value.trim();
    if (!text) {
        showToast("Announcement cannot be empty.", "error");
        return;
    }

    const announcements = getAnnouncements();
    announcements.unshift({
        id: "an_" + Date.now(),
        text,
        createdAt: new Date().toISOString()
    });
    setAnnouncements(announcements);
    textarea.value = "";
    showToast("Announcement posted.");
    renderAnnouncementsAdmin();
    renderAnnouncementsStudent();

    addNotification({
        user: "*",
        role: "student",
        message: "New announcement posted for all students."
    });
}

function renderAnnouncementsAdmin() {
    const container = document.getElementById("announcementListAdmin");
    if (!container) return;
    const announcements = getAnnouncements();
    if (announcements.length === 0) {
        container.innerHTML = `<p class="muted small">No announcements yet.</p>`;
        return;
    }

    container.innerHTML = announcements
        .map(a => {
            const date = new Date(a.createdAt);
            const timeStr = date.toLocaleString();
            return `
            <div class="announcement-item">
                <span class="text">${a.text}</span>
                <span class="time">${timeStr}</span>
            </div>`;
        })
        .join("");
}

function renderAnnouncementsStudent() {
    const container = document.getElementById("announcementListStudent");
    if (!container) return;
    const announcements = getAnnouncements();
    if (announcements.length === 0) {
        container.innerHTML = `<p class="muted small">No announcements yet. Stay tuned!</p>`;
        return;
    }

    container.innerHTML = announcements
        .map(a => {
            const date = new Date(a.createdAt);
            const timeStr = date.toLocaleString();
            return `
            <div class="announcement-item">
                <span class="text">${a.text}</span>
                <span class="time">${timeStr}</span>
            </div>`;
        })
        .join("");
}

/* ---------- Helper: Priority weight ---------- */

function priorityWeight(p) {
    const val = (p || "Medium").toLowerCase();
    if (val === "high") return 1;
    if (val === "medium") return 2;
    return 3; // low/others
}

/* ---------- Auto-assign admin to event ---------- */

function autoAssignAdminToEvent(ev, creator) {
    const dept = creator.department || "GENERAL";
    const admins = getUsers().filter(
        u => u.role === "admin" && (u.department || "GENERAL") === dept
    );

    if (admins.length === 0) {
        ev.assignedTo = creator.username;
        return ev;
    }

    const key = "lastAssignedIndex_" + dept;
    let idx = parseInt(localStorage.getItem(key) || "-1", 10);
    if (isNaN(idx)) idx = -1;
    idx = (idx + 1) % admins.length;
    localStorage.setItem(key, String(idx));

    const assigned = admins[idx];
    ev.assignedTo = assigned.username;

    addNotification({
        user: assigned.username,
        role: "admin",
        message: `New event auto-assigned to you: ${ev.title} (${ev.date})`
    });

    return ev;
}

/* ---------- Events (Admin) ---------- */

function addEvent() {
    const current = getCurrentUser();
    if (!current || current.role !== "admin") {
        showToast("Only admins can create events.", "error");
        return;
    }

    const title = document.getElementById("eventTitle")?.value?.trim();
    const date = document.getElementById("eventDate")?.value;
    const category = document.getElementById("eventCategory")?.value || "General";
    const priority = document.getElementById("eventPriority")?.value || "Medium";
    const limit = document.getElementById("eventLimit")?.value;
    const time = document.getElementById("eventTime")?.value?.trim();
    const venue = document.getElementById("eventVenue")?.value?.trim();
    const details = document.getElementById("eventDetails")?.value?.trim();
    const posterFile = document.getElementById("eventPoster")?.files?.[0] || null;

    if (!title || !date || !time || !venue) {
        showToast("Fill in title, date, time & venue.", "error");
        return;
    }

    function saveEvent(posterDataUrl) {
        let events = getEvents();
        const id = "ev_" + Date.now();

        let newEvent = {
            id,
            title,
            date,
            category,
            priority,
            limit: limit ? Number(limit) : null,
            time,
            venue,
            details,
            poster: posterDataUrl || null,
            department: current.department || "GENERAL",
            status: "Scheduled", // Scheduled | Completed | Cancelled
            createdAt: new Date().toISOString()
        };

        newEvent = autoAssignAdminToEvent(newEvent, current);

        events.push(newEvent);
        setEvents(events);

// 🔔 Send notification to all students about the new event
addNotification({
    user: "*",
    role: "student",
    message: `A new event has been added: "${title}".`
});

showToast("Event created.");
clearEventForm();
renderAdminEvents();
renderStudentEvents();
updateAnalytics();

        setEvents(events);
        showToast("Event created.");
        clearEventForm();
        renderAdminEvents();
        renderStudentEvents();
        updateAnalytics();
    }

    if (posterFile) {
        const reader = new FileReader();
        reader.onload = function (e) {
            saveEvent(e.target.result);
        };
        reader.readAsDataURL(posterFile);
    } else {
        saveEvent(null);
    }
}

function clearEventForm() {
    ["eventTitle", "eventDate", "eventLimit", "eventTime", "eventVenue", "eventDetails", "eventPoster"].forEach(
        id => {
            const el = document.getElementById(id);
            if (el) {
                el.value = "";
            }
        }
    );
}

function changeEventStatus(eventId, newStatus) {
    let events = getEvents();
    const idx = events.findIndex(e => e.id === eventId);
    if (idx === -1) return;
    const oldStatus = events[idx].status || "Scheduled";
    if (oldStatus === newStatus) return;

    events[idx].status = newStatus;
    setEvents(events);
    showToast(`Event status changed to ${newStatus}.`);

    // Notify registered students
    const regs = getRegistrations().filter(r => r.eventId === eventId);
    regs.forEach(r => {
        addNotification({
            user: r.student,
            role: "student",
            message: `Event "${events[idx].title}" status changed to ${newStatus}.`
        });
    });

    renderAdminEvents();
    renderStudentEvents();
}
// ---------- Delete event (Admin) ----------
function deleteEvent(eventId) {
    const confirmDelete = confirm("Are you sure you want to delete this event? This cannot be undone.");
    if (!confirmDelete) return;

    // Remove event itself
    let events = getEvents();
    const ev = events.find(e => e.id === eventId);
    events = events.filter(e => e.id !== eventId);
    setEvents(events);

    // Remove registrations for this event
    let regs = getRegistrations();
    const regsForEvent = regs.filter(r => r.eventId === eventId);
    regs = regs.filter(r => r.eventId !== eventId);
    setRegistrations(regs);

    // Remove attendance for this event (if used)
    const attendanceAll = JSON.parse(localStorage.getItem("attendance") || "[]");
    const attendanceFiltered = attendanceAll.filter(a => a.eventId !== eventId);
    localStorage.setItem("attendance", JSON.stringify(attendanceFiltered));

    // Optional: notify registered students that event was deleted
    if (ev && regsForEvent.length > 0) {
        regsForEvent.forEach(r => {
            addNotification({
                user: r.student,
                role: "student",
                message: `Event "${ev.title}" was deleted by admin.`
            });
        });
    }

    showToast("Event deleted.");

    // Refresh UI
    renderAdminEvents();
    renderStudentEvents();
    updateAnalytics();
}


function renderAdminEvents() {
    const container = document.getElementById("eventList");
    if (!container) return;

    const current = getCurrentUser();
    let events = getEvents();
    const registrations = getRegistrations();

    if (current && current.role === "admin") {
        const dept = current.department || "GENERAL";
        events = events.filter(e => (e.department || "GENERAL") === dept);
    }

    if (events.length === 0) {
        container.innerHTML = `<p class="muted small">No events created yet for your department.</p>`;
        return;
    }

    events.sort((a, b) => {
        const pw = priorityWeight(a.priority) - priorityWeight(b.priority);
        if (pw !== 0) return pw;
        return (a.date || "").localeCompare(b.date || "");
    });

    container.innerHTML = events
        .map(ev => {
            const count = registrations.filter(r => r.eventId === ev.id).length;
            const isFull = ev.limit && count >= ev.limit;
            const limitText = ev.limit ? `${count}/${ev.limit}` : `${count}`;
            const posterHtml = ev.poster
                ? `<div class="event-poster-wrap">
                        <img class="event-poster" src="${ev.poster}" alt="Poster for ${ev.title}">
                   </div>`
                : "";
            const status = (ev.status || "Scheduled").toLowerCase();
            const priority = (ev.priority || "Medium").toLowerCase();

            return `
            <div class="event-card">
                ${posterHtml}
                <div class="event-header">
                    <div>
                        <div class="event-title">${ev.title}</div>
                        <div class="event-meta">
                            <span>${ev.date || "Date TBA"}</span> • 
                            <span>${ev.time || "Time TBA"}</span> • 
                            <span>${ev.venue || "Venue TBA"}</span>
                        </div>
                        <div class="event-meta">
                            <span class="badge priority-badge priority-${priority}">Priority: ${ev.priority || "Medium"}</span>
                            <span class="badge status-badge status-${status}">Status: ${ev.status || "Scheduled"}</span>
                            <span class="badge">Assigned to: @${ev.assignedTo || "N/A"}</span>
                            <span class="badge">Registrations: ${limitText}</span>
                            ${isFull ? `<span class="badge" style="border-color:#ff4b6e;color:#ffb3c3;">Full</span>` : ""}
                        </div>
                    </div>
                    <span class="event-chip">${ev.category}</span>
                </div>
                <div class="event-meta">
                    <label class="small muted">Change status</label>
                    <select onchange="changeEventStatus('${ev.id}', this.value)">
                        <option value="Scheduled" ${ev.status === "Scheduled" || !ev.status ? "selected" : ""}>Scheduled</option>
                        <option value="Completed" ${ev.status === "Completed" ? "selected" : ""}>Completed</option>
                        <option value="Cancelled" ${ev.status === "Cancelled" ? "selected" : ""}>Cancelled</option>
                    </select>
                </div>
           <div class="event-actions">
    <button class="btn-secondary" onclick="openParticipantPreview('${ev.id}')">
        View participants
    </button>
    <a class="btn-secondary" href="attendence.html?eventId=${ev.id}" style="text-decoration:none;">
        Open attendance page
    </a>
    <button class="btn-secondary" onclick="deleteEvent('${ev.id}')">
        Delete event
    </button>
     
    <button class="btn-secondary" onclick="downloadParticipantList('${ev.id}')">
        Download list (CSV)
    </button>
   
    
</div>


            </div>`;
        })
        .join("");
}

// ---------- Download participant list as CSV (Admin) ----------
function downloadParticipantList(eventId) {
    const events = getEvents();
    const ev = events.find(e => e.id === eventId);
    if (!ev) {
        showToast("Event not found.", "error");
        return;
    }

    const regs = getRegistrations().filter(r => r.eventId === eventId);
    if (regs.length === 0) {
        showToast("No registrations to download yet.", "error");
        return;
    }

    const attendance = JSON.parse(localStorage.getItem("attendance") || "[]")
        .filter(a => a.eventId === eventId);

    // CSV header row
    const rows = [["Username", "Registered At", "Attendance Status", "Attendance Time"]];

    regs.forEach(r => {
        const attended = attendance.find(a => a.student === r.student);
        const regTime = r.registeredAt ? new Date(r.registeredAt).toLocaleString() : "";
        const attStatus = attended ? "Present" : "Not Marked";
        const attTime = attended ? new Date(attended.time).toLocaleString() : "";
        rows.push([`@${r.student}`, regTime, attStatus, attTime]);
    });

    // Convert to CSV
    const csv = rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const safeTitle = (ev.title || "event").replace(/[^a-z0-9]/gi, "_");
    a.href = url;
    a.download = `${safeTitle}_participants.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("Participant list downloaded.");
}


/* ---------- Events (Student) ---------- */

function renderStudentEvents() {
    const container = document.getElementById("eventListStudent");
    if (!container) return;

    const filter = document.getElementById("filterEvents")?.value || "all";
    let events = getEvents();
    const registrations = getRegistrations();
    const user = getCurrentUser();

    if (events.length === 0) {
        container.innerHTML = `<p class="muted small">No events yet. Check back soon!</p>`;
        return;
    }

    const today = new Date().toISOString().split("T")[0];
    if (filter === "upcoming") {
        events = events.filter(e => e.date >= today);
    } else if (filter === "past") {
        events = events.filter(e => e.date < today);
    }

    // Hide cancelled events for students
    events = events.filter(e => (e.status || "Scheduled") !== "Cancelled");

    events.sort((a, b) => {
        const pw = priorityWeight(a.priority) - priorityWeight(b.priority);
        if (pw !== 0) return pw;
        return (a.date || "").localeCompare(b.date || "");
    });

    container.innerHTML = events
        .map(ev => {
            const count = registrations.filter(r => r.eventId === ev.id).length;
            const alreadyReg = user
                ? registrations.some(r => r.eventId === ev.id && r.student === user.username)
                : false;
            const isFull = ev.limit && count >= ev.limit;
            const fullAndNotRegistered = isFull && !alreadyReg;
            const limitText = ev.limit ? `${count}/${ev.limit}` : `${count}`;

            const posterHtml = ev.poster
                ? `<div class="event-poster-wrap">
                        <img class="event-poster" src="${ev.poster}" alt="Poster for ${ev.title}">
                   </div>`
                : "";
            const status = (ev.status || "Scheduled").toLowerCase();
            const priority = (ev.priority || "Medium").toLowerCase();

            const registerLabel = fullAndNotRegistered
                ? "Registration Full"
                : (alreadyReg ? "Show my QR pass" : "Register");

            return `
            <div class="event-card">
                ${posterHtml}
                <div class="event-header">
                    <div>
                        <div class="event-title">${ev.title}</div>
                        <div class="event-meta">
                            <span>${ev.date || "Date TBA"}</span> • 
                            <span>${ev.time || "Time TBA"}</span> • 
                            <span>${ev.venue || "Venue TBA"}</span>
                        </div>
                    </div>
                    <span class="event-chip">${ev.category}</span>
                </div>
                <div class="event-meta">
                    <span class="badge priority-badge priority-${priority}">Priority: ${ev.priority || "Medium"}</span>
                    <span class="badge status-badge status-${status}">Status: ${ev.status || "Scheduled"}</span>
                    <span class="badge">Registered: ${limitText}</span>
                    ${fullAndNotRegistered
                        ? `<span class="badge" style="border-color:#ff4b6e;color:#ffb3c3;">Registration is full</span>`
                        : ""}
                </div>
                <p class="event-meta" style="margin-top:6px;">
                    ${ev.details || ""}
                </p>
                ${fullAndNotRegistered
                    ? `<p class="event-meta" style="color:#ffb3c3;">Registration for this event is full.</p>`
                    : ""}
                <div class="event-actions">
                    <button class="btn-primary"
                        onclick="handleStudentEventClick('${ev.id}')"
                        ${fullAndNotRegistered ? "disabled" : ""}>
                        ${registerLabel}
                    </button>
                </div>
            </div>`;
        })
        .join("");
}

function handleStudentEventClick(eventId) {
    const user = getCurrentUser();
    if (!user || user.role !== "student") {
        showToast("Login as a student to register.", "error");
        return;
    }

    let regs = getRegistrations();
    const already = regs.find(r => r.eventId === eventId && r.student === user.username);

    if (!already) {
        const events = getEvents();
        const ev = events.find(e => e.id === eventId);
        if (!ev) {
            showToast("Event not found.", "error");
            return;
        }

        const eventRegs = regs.filter(r => r.eventId === eventId);
        if (ev.limit && eventRegs.length >= ev.limit) {
            showToast("Registration is full for this event.", "error");
            renderStudentEvents();
            return;
        }

        regs.push({
            eventId,
            student: user.username,
            registeredAt: new Date().toISOString()
        });
        setRegistrations(regs);
        showToast("Registered! Click again to view your QR pass.");
        addNotification({
            user: user.username,
            role: "student",
            message: `You registered for "${ev.title}".`
        });
        renderStudentEvents();
        return;
    }

    // Already registered: show QR
    showStudentQR(eventId, user.username);
}

/* ---------- Student QR Modal ---------- */

function showStudentQR(eventId, username) {
    const modal = document.getElementById("studentQrModal");
    const qrContainer = document.getElementById("studentQrCode");
    if (!modal || !qrContainer) return;

    qrContainer.innerHTML = "";

    const payload = JSON.stringify({
        eventId,
        user: username,
        ts: Date.now()
    });

    // QRCode library from CDN in student.html
    // eslint-disable-next-line no-undef
    new QRCode(qrContainer, {
        text: payload,
        width: 200,
        height: 200
    });

    modal.classList.add("show");
}

function closeStudentQR() {
    const modal = document.getElementById("studentQrModal");
    const qrContainer = document.getElementById("studentQrCode");
    if (modal) modal.classList.remove("show");
    if (qrContainer) qrContainer.innerHTML = "";
}

/* ---------- Participants Modal (Admin) ---------- */

function openParticipantPreview(eventId) {
    const modal = document.getElementById("participantModal");
    const content = document.getElementById("participantPreviewContent");
    if (!modal || !content) return;

    const regs = getRegistrations().filter(r => r.eventId === eventId);
    const attendance = JSON.parse(localStorage.getItem("attendance") || "[]").filter(
        a => a.eventId === eventId
    );

    if (regs.length === 0) {
        content.innerHTML = `<p class="muted small">No registrations yet.</p>`;
    } else {
        const html = regs
            .map(r => {
                const attended = attendance.some(a => a.student === r.student);
                const date = new Date(r.registeredAt);
                return `
                <div class="announcement-item">
                    <span class="text">@${r.student}</span>
                    <span class="time">
                        Reg: ${date.toLocaleString()}<br>
                        ${attended ? "✅ Attended" : "⏳ Not marked"}
                    </span>
                </div>`;
            })
            .join("");

        content.innerHTML = html;
    }

    modal.classList.add("show");
}

function closeParticipantPreview() {
    const modal = document.getElementById("participantModal");
    if (modal) modal.classList.remove("show");
}
// ---------- Download participant list as CSV (Admin) ----------
function downloadParticipantList(eventId) {
    const events = getEvents();
    const ev = events.find(e => e.id === eventId);
    if (!ev) {
        showToast("Event not found.", "error");
        return;
    }

    const regs = getRegistrations().filter(r => r.eventId === eventId);
    if (regs.length === 0) {
        showToast("No registrations to download yet.", "error");
        return;
    }

    const attendance = JSON.parse(localStorage.getItem("attendance") || "[]").filter(
        a => a.eventId === eventId
    );

    // Escape CSV field
    function esc(val) {
        if (val === null || val === undefined) val = "";
        val = String(val).replace(/"/g, '""');
        return `"${val}"`;
    }

    const rows = [];
    rows.push(["Username", "Registered At", "Attendance Status", "Attendance Time"]);

    regs.forEach(r => {
        const att = attendance.find(a => a.student === r.student);
        const regTime = r.registeredAt ? new Date(r.registeredAt).toLocaleString() : "";
        const attStatus = att ? "Present" : "Not marked";
        const attTime = att ? new Date(att.time).toLocaleString() : "";

        rows.push([`@${r.student}`, regTime, attStatus, attTime]);
    });

    const csv = rows
        .map(row => row.map(esc).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const safeTitle = (ev.title || "event").replace(/[^a-z0-9]/gi, "_");
    a.href = url;
    a.download = `${safeTitle}_participants.csv`;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast("Participant list downloaded.");
}

/* ---------- Analytics (Admin) ---------- */

function updateAnalytics() {
    const box = document.getElementById("analyticsBox");
    if (!box) return;

    const current = getCurrentUser();
    const dept = current && current.department ? current.department : "GENERAL";

    let events = getEvents();
    events = events.filter(e => (e.department || "GENERAL") === dept);

    const regs = getRegistrations();

    if (events.length === 0) {
        box.innerHTML = `<p class="muted small">Create some events to see stats.</p>`;
        return;
    }

    const totalEvents = events.length;
    const eventIds = events.map(e => e.id);
    const deptRegs = regs.filter(r => eventIds.includes(r.eventId));
    const totalRegs = deptRegs.length;

    const byCategory = {};
    events.forEach(ev => {
        const cat = ev.category || "General";
        byCategory[cat] = (byCategory[cat] || 0) + 1;
    });

    const popular = {};
    deptRegs.forEach(r => {
        popular[r.eventId] = (popular[r.eventId] || 0) + 1;
    });

    let topEventTitle = "N/A";
    let topEventCount = 0;
    events.forEach(ev => {
        const c = popular[ev.id] || 0;
        if (c > topEventCount) {
            topEventCount = c;
            topEventTitle = ev.title;
        }
    });

    box.innerHTML = `
        <div class="stat-pill">Dept: <strong>${dept}</strong></div>
        <div class="stat-pill">Total events: <strong>${totalEvents}</strong></div>
        <div class="stat-pill">Total registrations: <strong>${totalRegs}</strong></div>
        <div style="margin-top:8px;">
            <span class="muted small">Events by category:</span><br>
            ${Object.entries(byCategory)
                .map(([cat, count]) => `<span class="badge">${cat}: ${count}</span>`)
                .join(" ")}
        </div>
        <div style="margin-top:8px;">
            <span class="muted small">Most popular event:</span><br>
            <span class="badge">${topEventTitle} (${topEventCount} registrations)</span>
        </div>
    `;
}

/* ---------- Page Initializer ---------- */

function initPage() {
    setupButtonRipples();

    const title = document.title.toLowerCase();

    if (title.includes("admin dashboard")) {
        const user = getCurrentUser();
        if (!user || user.role !== "admin") {
            showToast("Please login as admin.", "error");
            setTimeout(() => (window.location.href = "index.html"), 900);
            return;
        }
        const deptLabel = document.getElementById("adminDeptLabel");
        if (deptLabel) {
            deptLabel.textContent = `Logged in as @${user.username} • Department: ${
                user.department || "GENERAL"
            }`;
        }
        renderAnnouncementsAdmin();
        renderAdminEvents();
        updateAnalytics();
        setupNotificationUI();
    }

    if (title.includes("student dashboard")) {
        const user = getCurrentUser();
        if (!user || user.role !== "student") {
            showToast("Please login as student.", "error");
            setTimeout(() => (window.location.href = "index.html"), 900);
            return;
        }
        renderAnnouncementsStudent();
        renderStudentEvents();
        setupNotificationUI();
    }

    if (title.includes("login")) {
        // nothing extra
    }

    if (title.includes("signup")) {
        // nothing extra
    }
}

document.addEventListener("DOMContentLoaded", initPage);

const STORAGE_KEY = "growschools_multifile_v1";

const EYE_OPEN_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c6 0 10 8 10 8a18.5 18.5 0 0 1-3.1 4.2"/><path d="M6.6 6.6A18.3 18.3 0 0 0 2 12s4 8 10 8a10.7 10.7 0 0 0 5.4-1.5"/></svg>`;

const DEFAULT_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3L1 8.5L12 14L20 10V17H22V8.5L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 16.68L5 13.18Z"/></svg>`;

const INITIAL_STATE = {
  session: null,
  previewCode: null,
  schools: {},
  users: [
    { role: "platform_admin", school: null, name: "Grow-Schools Admin", email: "admin@growschools.app", pass: "admin123", roll: "-" }
  ],
  posts: [],
  attendance: {}
};

let state = loadState();

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(INITIAL_STATE);
  } catch {
    return structuredClone(INITIAL_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function initPasswordToggles() {
  document.querySelectorAll(".eye-btn").forEach(btn => {
    btn.innerHTML = EYE_OPEN_SVG;
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.setAttribute("aria-pressed", String(isHidden));
      btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
      btn.innerHTML = isHidden ? EYE_OFF_SVG : EYE_OPEN_SVG;
    });
  });
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastT);
  window._toastT = setTimeout(() => el.classList.remove("show"), 2400);
}

function setBrandVisual(color, logoUrl) {
  document.documentElement.style.setProperty("--primary", color || "#16a34a");
  const mark = document.getElementById("brandMark");
  if (logoUrl) {
    mark.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="Brand Logo" />`;
    mark.querySelector("img").onerror = () => { mark.innerHTML = DEFAULT_SVG; };
  } else {
    mark.innerHTML = DEFAULT_SVG;
  }
}

function applyGrowSchoolsBrand() {
  setBrandVisual("#16a34a", null);
  document.getElementById("headerTitle").textContent = "Grow-Schools OS";
  document.getElementById("headerSub").textContent = "Unified Institutional Control & Academic Network";
}

function applySchoolBrand(code) {
  const sc = state.schools[code];
  if (!sc) return applyGrowSchoolsBrand();
  setBrandVisual(sc.primary, sc.logo);
  document.getElementById("headerTitle").textContent = sc.name;
  document.getElementById("headerSub").textContent = sc.desc || "Grow-Schools Partner Institution";
}

function login() {
  const code = document.getElementById("schoolCodeInput").value.trim().toUpperCase();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const pass = document.getElementById("loginPass").value;

  const user = state.users.find(u => u.email.toLowerCase() === email && u.pass === pass);
  if (!user) return toast("Invalid credentials.");
  if (user.role !== "platform_admin" && (!code || user.school !== code)) {
    return toast("School code does not match this account.");
  }

  state.session = user;
  state.previewCode = user.role === "platform_admin" ? null : user.school;
  saveState();
  enterWorkspace();
}

function logout() {
  state.session = null;
  state.previewCode = null;
  saveState();
  document.getElementById("appView").classList.add("hidden");
  document.getElementById("logoutBtn").classList.add("hidden");
  document.getElementById("authView").classList.remove("hidden");
  document.getElementById("loginPass").value = "";
  applyGrowSchoolsBrand();
}

function enterWorkspace() {
  const u = state.session;
  document.getElementById("authView").classList.add("hidden");
  document.getElementById("appView").classList.remove("hidden");
  document.getElementById("logoutBtn").classList.remove("hidden");

  const isPlatform = u.role === "platform_admin";
  const isStaff = u.role === "teacher" || u.role === "admin";

  document.getElementById("tabPlatformBtn").classList.toggle("hidden", !isPlatform);
  document.getElementById("tabStudentsBtn").classList.toggle("hidden", !isStaff);
  document.getElementById("teacherPostBox").classList.toggle("hidden", !isStaff);
  document.getElementById("saveAttBtn").classList.toggle("hidden", !isStaff);

  if (isPlatform) {
    applyGrowSchoolsBrand();
    switchTab("platformTab");
  } else {
    applySchoolBrand(u.school);
    const sc = state.schools[u.school] || {};
    document.getElementById("brandName").value = sc.name || "";
    document.getElementById("brandLogo").value = sc.logo || "";
    document.getElementById("brandColor").value = sc.primary || "#16a34a";
    document.getElementById("brandDesc").value = sc.desc || "";
    switchTab("academicsTab");
  }

  renderAll();
}

function switchTab(id) {
  ["platformTab", "academicsTab", "attendanceTab", "studentsTab"].forEach(t => {
    document.getElementById(t).classList.toggle("hidden", t !== id);
  });
  const map = {
    platformTab: "tabPlatformBtn",
    academicsTab: "tabAcademicsBtn",
    attendanceTab: "tabAttendanceBtn",
    studentsTab: "tabStudentsBtn"
  };
  Object.entries(map).forEach(([tab, btn]) => {
    document.getElementById(btn).classList.toggle("active", tab === id);
  });
}

function addSchool() {
  if (state.session?.role !== "platform_admin") return toast("Unauthorized.");
  const code = document.getElementById("newSchoolCode").value.trim().toUpperCase();
  const name = document.getElementById("newSchoolName").value.trim();
  const primary = document.getElementById("newSchoolColor").value || "#16a34a";
  const logo = document.getElementById("newSchoolLogo").value.trim();
  const desc = document.getElementById("newSchoolDesc").value.trim();
  const adminName = document.getElementById("newSchoolAdminName").value.trim() || "School Lead";
  const adminEmail = document.getElementById("newSchoolAdminEmail").value.trim().toLowerCase();
  const adminPass = document.getElementById("newSchoolAdminPass").value;

  if (!code || !name || !adminEmail || !adminPass) return toast("Complete all required fields.");
  if (state.schools[code]) return toast("School code already exists.");

  state.schools[code] = { name, desc, logo, primary };
  state.users.push({ role: "teacher", school: code, name: adminName, email: adminEmail, pass: adminPass, roll: "-" });

  ["newSchoolCode", "newSchoolName", "newSchoolLogo", "newSchoolDesc", "newSchoolAdminName", "newSchoolAdminEmail", "newSchoolAdminPass"]
    .forEach(id => { document.getElementById(id).value = ""; });

  saveState();
  renderAll();
  toast(`Registered ${name}`);
}

function deleteSchool(code) {
  if (state.session?.role !== "platform_admin") return;
  delete state.schools[code];
  state.users = state.users.filter(u => u.school !== code);
  state.posts = state.posts.filter(p => p.school !== code);
  if (state.previewCode === code) state.previewCode = null;
  saveState();
  renderAll();
  toast(`Removed ${code}`);
}

function addPost() {
  const u = state.session;
  if (u.role === "student") return toast("Unauthorized.");
  const type = document.getElementById("postType").value;
  const title = document.getElementById("postTitle").value.trim();
  const body = document.getElementById("postBody").value.trim();
  if (!title || !body) return toast("Enter title and details.");
  state.posts.unshift({ school: u.school, type, title, body });
  document.getElementById("postTitle").value = "";
  document.getElementById("postBody").value = "";
  saveState();
  renderAll();
  toast("Published");
}

function createStudent() {
  const u = state.session;
  if (u.role === "student") return toast("Unauthorized.");
  const name = document.getElementById("stuName").value.trim();
  const roll = document.getElementById("stuRoll").value.trim();
  const email = document.getElementById("stuEmail").value.trim().toLowerCase();
  const pass = document.getElementById("stuPass").value;
  if (!name || !email || !pass) return toast("Complete all student fields.");
  state.users.push({ role: "student", school: u.school, name, roll, email, pass });
  ["stuName", "stuRoll", "stuEmail", "stuPass"].forEach(id => { document.getElementById(id).value = ""; });
  saveState();
  renderAll();
  toast("Student account created");
}

function saveBranding() {
  const u = state.session;
  if (u.role === "student") return toast("Unauthorized.");
  const sc = state.schools[u.school];
  if (!sc) return;
  sc.name = document.getElementById("brandName").value.trim() || sc.name;
  sc.logo = document.getElementById("brandLogo").value.trim();
  sc.primary = document.getElementById("brandColor").value || sc.primary;
  sc.desc = document.getElementById("brandDesc").value.trim();
  applySchoolBrand(u.school);
  saveState();
  toast("Identity updated");
}

function saveAttendance() {
  const u = state.session;
  const date = document.getElementById("attDate").value;
  document.querySelectorAll(".att-select").forEach(sel => {
    state.attendance[`${u.school}_${date}_${sel.dataset.email}`] = sel.value;
  });
  saveState();
  toast("Attendance saved");
}

function renderAttendance() {
  const u = state.session;
  if (!u) return;
  const code = u.role === "platform_admin" ? state.previewCode : u.school;
  const date = document.getElementById("attDate").value;
  const isStaff = u.role === "teacher" || u.role === "admin";
  const students = code ? state.users.filter(x => x.school === code && x.role === "student") : [];
  const tbody = document.getElementById("attendanceBody");
  tbody.innerHTML = students.length ? students.map(s => {
    const status = state.attendance[`${code}_${date}_${s.email}`] || "Present";
    const cell = isStaff
      ? `<select class="att-select compact-input" data-email="${escapeHtml(s.email)}"><option ${status === "Present" ? "selected" : ""}>Present</option><option ${status === "Absent" ? "selected" : ""}>Absent</option></select>`
      : `<strong>${escapeHtml(status)}</strong>`;
    return `<tr><td>${escapeHtml(s.name)}</td><td>${escapeHtml(s.roll || "-")}</td><td>${cell}</td></tr>`;
  }).join("") : `<tr><td colspan="3" class="muted">No student records available.</td></tr>`;
}

function renderAll() {
  const u = state.session;
  if (!u) return;
  const code = u.role === "platform_admin" ? state.previewCode : u.school;

  document.getElementById("statRole").textContent = u.role === "platform_admin" ? "ADMIN" : u.role.toUpperCase();
  document.getElementById("statSchools").textContent = Object.keys(state.schools).length;
  document.getElementById("statStudents").textContent = state.users.filter(x => x.role === "student" && (!code || x.school === code)).length;
  document.getElementById("statPosts").textContent = state.posts.filter(p => !code || p.school === code).length;

  const entries = Object.entries(state.schools);
  document.getElementById("schoolsList").innerHTML = entries.length ? entries.map(([c, s]) => `
    <div class="school-row">
      <div class="school-left">
        ${s.logo ? `<img src="${escapeHtml(s.logo)}" alt="${escapeHtml(s.name)}" />` : ""}
        <div>
          <strong>${escapeHtml(s.name)}</strong> <span class="badge">${escapeHtml(c)}</span>
          <div class="muted" style="margin:3px 0 0;">${escapeHtml(s.desc || "")}</div>
        </div>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="ghost" onclick="inspectSchool('${escapeHtml(c)}')">Inspect</button>
        <button type="button" class="danger" onclick="deleteSchool('${escapeHtml(c)}')">Delete</button>
      </div>
    </div>
  `).join("") : `<p class="muted">No schools registered yet.</p>`;

  const posts = code ? state.posts.filter(p => p.school === code) : state.posts;
  document.getElementById("postsList").innerHTML = posts.length
    ? posts.map(p => `<div class="feed-item"><span class="badge">${escapeHtml(p.type)}</span> <strong style="margin-left:8px;">${escapeHtml(p.title)}</strong><p style="margin:8px 0 0;color:var(--muted);">${escapeHtml(p.body)}</p></div>`).join("")
    : `<p class="muted">No academic updates published yet.</p>`;

  const students = state.users.filter(x => x.school === u.school && x.role === "student");
  document.getElementById("studentList").innerHTML = students.length
    ? students.map(s => `<li style="margin-bottom:6px;">${escapeHtml(s.name)} — Roll ${escapeHtml(s.roll || "-")} (${escapeHtml(s.email)})</li>`).join("")
    : `<li class="muted">No students enrolled yet.</li>`;

  renderAttendance();
}

function inspectSchool(code) {
  state.previewCode = code;
  saveState();
  applySchoolBrand(code);
  switchTab("academicsTab");
  renderAll();
}

document.getElementById("attDate").valueAsDate = new Date();
initPasswordToggles();
applyGrowSchoolsBrand();

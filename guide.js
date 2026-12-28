const GROW_SCHOOLS_GUIDE = {
  steps: [
    {
      title: "1. Multi-School Theming",
      detail: "Each registered school stores its own code, logo, accent color, and description so the header and buttons adapt automatically."
    },
    {
      title: "2. Locked Student Enrollment",
      detail: "Students never see a public sign-up form. Only authenticated staff can create student accounts inside their own school."
    },
    {
      title: "3. Scoped Academic Records",
      detail: "Attendance registers, syllabus updates, notes, and announcements are filtered by school code to prevent cross-school leaks."
    }
  ],
  roles: [
    { role: "Platform Admin", access: "Registers & removes schools, sets initial staff credentials, inspects school themes." },
    { role: "Teacher / School Lead", access: "Creates student accounts, marks daily attendance, publishes syllabus, notes & notices, edits branding." },
    { role: "Student", access: "Read-only access to their own school's feed and attendance status." }
  ],
  checklist: [
    "Move passwords from browser storage to Supabase Auth or Firebase Auth.",
    "Hash/verify staff-issued invites server-side via Edge Functions.",
    "Enable Row-Level Security (RLS) so every query checks school_id.",
    "Upload logos and syllabus PDFs to object storage instead of raw URLs."
  ]
};

function renderGuide() {
  let stepIndex = 0;

  const renderTourStep = () => {
    const step = GROW_SCHOOLS_GUIDE.steps[stepIndex];
    document.getElementById("guideTour").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <strong>${step.title}</strong>
        <button type="button" class="ghost" style="padding:5px 10px;font-size:12px;" id="nextTourBtn">Next</button>
      </div>
      <p class="muted" style="margin:8px 0 0;">${step.detail}</p>
    `;
    document.getElementById("nextTourBtn").onclick = () => {
      stepIndex = (stepIndex + 1) % GROW_SCHOOLS_GUIDE.steps.length;
      renderTourStep();
    };
  };

  renderTourStep();

  document.getElementById("guideRoles").innerHTML = GROW_SCHOOLS_GUIDE.roles
    .map(r => `<div class="role-card"><strong>${r.role}</strong><div class="muted" style="margin:4px 0 0;">${r.access}</div></div>`)
    .join("");

  document.getElementById("guideChecklist").innerHTML = GROW_SCHOOLS_GUIDE.checklist
    .map(item => `<li>${item}</li>`)
    .join("");
}

function toggleGuide(open) {
  const drawer = document.getElementById("guideDrawer");
  drawer.classList.toggle("hidden", !open);
  if (open) renderGuide();
}

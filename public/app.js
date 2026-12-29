const FONT_CATALOG = [
  {
    id: 'sourcesanspro',
    name: 'Source Sans Pro',
    tag: 'Recommended · Modern Tech Sans',
    desc: 'Crisp, open letterforms and clean bold hierarchy for experienced developers.',
    css: "'Source Sans 3', 'Source Sans Pro', 'Segoe UI', Arial, sans-serif"
  },
  {
    id: 'carlito',
    name: 'Carlito',
    tag: 'Calibri-Style Corporate Sans',
    desc: 'Metric-compatible Calibri look; familiar to HR and enterprise recruiters.',
    css: "'Carlito', 'Calibri', 'Segoe UI', Arial, sans-serif"
  },
  {
    id: 'lato',
    name: 'Lato',
    tag: 'Clean Contemporary Sans',
    desc: 'Warm geometric-humanist sans-serif with balanced proportions.',
    css: "'Lato', 'Segoe UI', Arial, sans-serif"
  },
  {
    id: 'xcharter',
    name: 'XCharter',
    tag: 'Executive Modern Serif',
    desc: 'Sharp, authoritative serif favored for senior engineering & leadership resumes.',
    css: "'Lora', 'Charter', 'Bitstream Charter', Georgia, serif"
  },
  {
    id: 'lmodern',
    name: 'Latin Modern',
    tag: 'Classic LaTeX Serif',
    desc: 'Traditional academic and Computer Modern LaTeX typography.',
    css: "'Latin Modern Roman', 'Computer Modern', 'Times New Roman', Georgia, serif"
  }
];

const SECTION_META = {
  summary: { label: 'Professional Summary', toggleKey: 'showSummary' },
  experience: { label: 'Experience', toggleKey: 'showExperience' },
  projects: { label: 'Personal Projects', toggleKey: 'showProjects' },
  skills: { label: 'Skills', toggleKey: 'showSkills' },
  education: { label: 'Education', toggleKey: 'showEducation' },
  achievements: { label: 'Achievements', toggleKey: 'showAchievements' },
  certifications: { label: 'Certifications', toggleKey: 'showCertifications' }
};

const state = {
  resume: null,
  latexCode: '',
  extractedPdfText: '',
  activeEditorTab: 'layout',
  activeRightTab: 'preview',
  compilerAvailable: false,
  compilerName: null,
  saveTimer: null,
  atsTimer: null
};

const el = {
  compilerBadge: document.getElementById('compilerBadge'),
  headerAtsScore: document.getElementById('headerAtsScore'),
  atsBadgeBtn: document.getElementById('atsBadgeBtn'),
  saveStatus: document.getElementById('saveStatus'),
  editorTabs: document.getElementById('editorTabs'),
  editorContent: document.getElementById('editorContent'),
  rightTabs: document.getElementById('rightTabs'),
  paperStage: document.getElementById('paperStage'),
  previewFontMeta: document.getElementById('previewFontMeta'),
  recompileBtn2: document.getElementById('recompileBtn2'),
  directDownloadPdfLink: document.getElementById('directDownloadPdfLink'),
  compiledPdfFrame: document.getElementById('compiledPdfFrame'),
  pdfPlaceholder: document.getElementById('pdfPlaceholder'),
  compiledPdfMeta: document.getElementById('compiledPdfMeta'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  importJsonInput: document.getElementById('importJsonInput'),
  jdInput: document.getElementById('jdInput'),
  runAtsBtn: document.getElementById('runAtsBtn'),
  atsScoreBig: document.getElementById('atsScoreBig'),
  scoreRing: document.getElementById('scoreRing'),
  atsVerdictTitle: document.getElementById('atsVerdictTitle'),
  atsVerdictSub: document.getElementById('atsVerdictSub'),
  atsMiniStats: document.getElementById('atsMiniStats'),
  jdResultsCard: document.getElementById('jdResultsCard'),
  jdMatchPct: document.getElementById('jdMatchPct'),
  matchedCount: document.getElementById('matchedCount'),
  missingCount: document.getElementById('missingCount'),
  matchedChips: document.getElementById('matchedChips'),
  missingChips: document.getElementById('missingChips'),
  atsChecksList: document.getElementById('atsChecksList'),
  atsRecommendations: document.getElementById('atsRecommendations'),
  pdfIntegrityBox: document.getElementById('pdfIntegrityBox'),
  extractedPdfPre: document.getElementById('extractedPdfPre'),
  uploadPdfTestInput: document.getElementById('uploadPdfTestInput'),
  toast: document.getElementById('toast')
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, isError = false) {
  el.toast.textContent = msg;
  el.toast.classList.toggle('error', isError);
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 3600);
}

function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.details ? `${data.error}\n${data.details}` : (data.error || 'Request failed'));
  }
  return data;
}

// --- TAB SWITCHING ---
function switchEditorTab(tab) {
  state.activeEditorTab = tab;
  el.editorTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.editorTab === tab);
  });
  renderEditor();
}

function switchRightTab(tab) {
  state.activeRightTab = tab;
  el.rightTabs.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.rightTab === tab);
  });
  document.querySelectorAll('.right-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${tab}`);
  });
}

// --- EDITOR RENDERING ---
function renderEditor() {
  if (!state.resume) return;
  const r = state.resume;
  const tab = state.activeEditorTab;

  if (tab === 'layout') {
    const s = r.settings || {};
    const activeFontId = s.fontFamily || 'sourcesanspro';
    const fullOrder = ['summary', 'experience', 'projects', 'skills', 'education', 'achievements', 'certifications'];
    const filteredSaved = Array.isArray(s.sectionOrder) ? s.sectionOrder.filter((k) => SECTION_META[k]) : [];
    const currentOrder = filteredSaved.length
      ? [...filteredSaved, ...fullOrder.filter((k) => !filteredSaved.includes(k))]
      : fullOrder;

    el.editorContent.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h3>Font Family (Uniform Across Entire Resume)</h3>
        </div>
        <div class="font-cards">
          ${FONT_CATALOG.map((f) => {
            const isActive = f.id === activeFontId;
            return `
              <button type="button" class="font-card ${isActive ? 'active' : ''}" data-select-font="${f.id}">
                <div style="font-family:${f.css};">
                  <div class="font-card-name">${escapeHtml(f.name)}</div>
                  <div class="font-card-sample">${escapeHtml(f.desc)}</div>
                </div>
                <span class="font-card-badge">${isActive ? 'Active' : escapeHtml(f.tag)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>Typography, Spacing &amp; Header Alignment</h3></div>
        <div class="form-grid">
          <div class="field">
            <label>Font Size</label>
            <select data-bind="settings.fontSize">
              <option value="10pt" ${(s.fontSize || '10pt') === '10pt' ? 'selected' : ''}>10pt (Recommended)</option>
              <option value="11pt" ${s.fontSize === '11pt' ? 'selected' : ''}>11pt</option>
              <option value="12pt" ${s.fontSize === '12pt' ? 'selected' : ''}>12pt</option>
            </select>
          </div>
          <div class="field">
            <label>Line Spacing</label>
            <select data-bind-num="settings.lineSpacing">
              <option value="1.0" ${Number(s.lineSpacing) === 1.0 ? 'selected' : ''}>Compact (1.00 — Fits more content)</option>
              <option value="1.12" ${!s.lineSpacing || Number(s.lineSpacing) === 1.12 ? 'selected' : ''}>Balanced (1.12 — Recommended)</option>
              <option value="1.22" ${Number(s.lineSpacing) === 1.22 ? 'selected' : ''}>Relaxed (1.22 — Airy reading)</option>
            </select>
          </div>
          <div class="field">
            <label>Page Margins (inches)</label>
            <input type="number" step="0.02" min="0.35" max="0.80" data-bind-num="settings.margin" value="${s.margin ?? 0.45}" />
          </div>
          <div class="field">
            <label>Section &amp; Bullet Density</label>
            <select data-bind="settings.density">
              <option value="tight" ${s.density === 'tight' ? 'selected' : ''}>Tight (Maximize 1-page fit)</option>
              <option value="normal" ${(s.density || 'normal') === 'normal' ? 'selected' : ''}>Normal (Recommended)</option>
              <option value="spacious" ${s.density === 'spacious' ? 'selected' : ''}>Spacious (2-page comfort)</option>
            </select>
          </div>
          <div class="field">
            <label>Header Alignment</label>
            <select data-bind="settings.headerAlign">
              <option value="left" ${(s.headerAlign || 'left') === 'left' ? 'selected' : ''}>Left-Aligned (Modern Executive)</option>
              <option value="center" ${s.headerAlign === 'center' ? 'selected' : ''}>Centered (Classic ATS Header)</option>
            </select>
          </div>
          <div class="field">
            <label>Section Heading Color</label>
            <select data-bind="settings.accentColor">
              <option value="navy" ${(s.accentColor || 'navy') === 'navy' ? 'selected' : ''}>Blue (Recommended)</option>
              <option value="classic" ${s.accentColor === 'classic' ? 'selected' : ''}>Classic Black</option>
            </select>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Section Order &amp; Visibility</h3>
          <span class="muted-small">Drag rows to reorder</span>
        </div>
        <div class="section-order-list" id="sectionOrderList">
          ${currentOrder.map((key, idx) => {
            const meta = SECTION_META[key];
            if (!meta) return '';
            const visible = s[meta.toggleKey] !== false;
            return `
              <div class="section-order-item" draggable="true" data-drag-kind="section" data-drag-idx="${idx}">
                <label class="toggle-label">
                  <input type="checkbox" data-bind-bool="settings.${meta.toggleKey}" ${visible ? 'checked' : ''} />
                  <span>${escapeHtml(meta.label)}</span>
                </label>
                <span class="drag-handle" title="Drag to reorder">⋮⋮ Drag</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (tab === 'basics') {
    const b = r.basics || {};
    const s = r.settings || {};
    el.editorContent.innerHTML = `
      <div class="card">
        <div class="card-header"><h3>Contact &amp; Header</h3></div>
        <div class="form-grid">
          <div class="field"><label>Full Name</label><input data-bind="basics.fullName" value="${escapeHtml(b.fullName)}" /></div>
          <div class="field"><label>Target Title / Headline</label><input data-bind="basics.headline" value="${escapeHtml(b.headline)}" /></div>
          <div class="field"><label>Email</label><input data-bind="basics.email" value="${escapeHtml(b.email)}" /></div>
          <div class="field"><label>Phone</label><input data-bind="basics.phone" value="${escapeHtml(b.phone)}" /></div>
          <div class="field"><label>Location</label><input data-bind="basics.location" value="${escapeHtml(b.location)}" /></div>
          <div class="field"><label>LinkedIn URL</label><input data-bind="basics.linkedin" value="${escapeHtml(b.linkedin)}" /></div>
          <div class="field"><label>GitHub URL</label><input data-bind="basics.github" value="${escapeHtml(b.github)}" /></div>
          <div class="field"><label>Portfolio / Website</label><input data-bind="basics.website" value="${escapeHtml(b.website)}" /></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Professional Summary</h3>
          <label class="toggle-label">
            <input type="checkbox" data-bind-bool="settings.showSummary" ${s.showSummary !== false ? 'checked' : ''} />
            Show section
          </label>
        </div>
        <div class="field">
          <textarea data-bind="summary" rows="5" placeholder="2–3 concise sentences highlighting years of experience, core tech stack, and measurable impact...">${escapeHtml(r.summary)}</textarea>
        </div>
      </div>
    `;
  } else if (tab === 'experience') {
    const items = r.experience || [];
    el.editorContent.innerHTML = `
      <div class="card-header">
        <h3>Work Experience (${items.length})</h3>
        <button class="btn btn-primary btn-sm" id="addExpBtn">+ Add Experience</button>
      </div>
      ${items.map((exp, i) => `
        <div class="card" data-drag-kind="experience" data-drag-idx="${i}">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="drag-handle" data-handle-for="card" title="Drag to reorder">⋮⋮</span>
              <h3>${escapeHtml(exp.role || 'New Role')} ${exp.company ? `@ ${escapeHtml(exp.company)}` : ''}</h3>
            </div>
            <div class="btn-group">
              <button class="btn btn-danger btn-sm" data-del="experience:${i}">Delete</button>
            </div>
          </div>
          <div class="form-grid">
            <div class="field"><label>Job Title / Role</label><input data-arr="experience.${i}.role" value="${escapeHtml(exp.role)}" /></div>
            <div class="field"><label>Company</label><input data-arr="experience.${i}.company" value="${escapeHtml(exp.company)}" /></div>
            <div class="field"><label>Location</label><input data-arr="experience.${i}.location" value="${escapeHtml(exp.location)}" /></div>
            <div class="form-grid" style="gap:6px;">
              <div class="field"><label>Start Date</label><input data-arr="experience.${i}.startDate" value="${escapeHtml(exp.startDate)}" /></div>
              <div class="field"><label>End Date</label><input data-arr="experience.${i}.endDate" value="${escapeHtml(exp.endDate)}" /></div>
            </div>
          </div>
          <div class="bullets-wrap">
            <div class="card-header" style="margin-bottom:4px;">
              <label style="font-size:11.5px;color:var(--muted);font-weight:600;">Impact Bullets (start with action verbs + include numbers/%)</label>
              <button class="btn btn-secondary btn-sm" data-add-bullet="experience.${i}">+ Add Bullet</button>
            </div>
            ${(exp.bullets || []).map((b, bi) => `
              <div class="bullet-row">
                <textarea data-bullet="experience.${i}.${bi}">${escapeHtml(b)}</textarea>
                <button class="icon-btn" data-del-bullet="experience.${i}.${bi}" title="Remove bullet">✕</button>
              </div>
            `).join('')}
          </div>
          <div class="bullets-wrap" style="margin-top:12px;border-top:1px solid var(--border);padding-top:10px;">
            <div class="card-header" style="margin-bottom:6px;">
              <label style="font-size:11.5px;color:var(--muted);font-weight:600;">Projects Under This Role (${(exp.subProjects || []).length})</label>
              <button class="btn btn-secondary btn-sm" data-add-subproj="${i}">+ Add Project</button>
            </div>
            ${(exp.subProjects || []).map((sp, si) => `
              <div class="card" style="background:#0d1424;margin-bottom:8px;" data-drag-kind="subproj:${i}" data-drag-idx="${si}">
                <div class="card-header" style="margin-bottom:6px;">
                  <span class="drag-handle" data-handle-for="card" title="Drag to reorder">⋮⋮</span>
                  <input style="flex:1;padding:6px 9px;border-radius:6px;border:1px solid #334155;background:#0f172a;color:var(--text);font-weight:600;" placeholder="Application / Module Name" data-sp-name="${i}.${si}" value="${escapeHtml(sp.name)}" />
                  <div class="btn-group">
                    <button class="btn btn-secondary btn-sm" data-add-sp-bullet="${i}.${si}">+ Bullet</button>
                    <button class="btn btn-danger btn-sm" data-del-sp="${i}.${si}">Remove</button>
                  </div>
                </div>
                <div class="bullets-wrap" style="margin-top:4px;">
                  ${(sp.bullets || []).map((sb, sbi) => `
                    <div class="bullet-row">
                      <textarea data-sp-bullet="${i}.${si}.${sbi}">${escapeHtml(sb)}</textarea>
                      <button class="icon-btn" data-del-sp-bullet="${i}.${si}.${sbi}" title="Remove bullet">✕</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    `;
  } else if (tab === 'projects') {
    const items = r.projects || [];
    el.editorContent.innerHTML = `
      <div class="card-header">
        <h3>Projects (${items.length})</h3>
        <button class="btn btn-primary btn-sm" id="addProjBtn">+ Add Project</button>
      </div>
      ${items.map((proj, i) => `
        <div class="card" data-drag-kind="projects" data-drag-idx="${i}">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="drag-handle" data-handle-for="card" title="Drag to reorder">⋮⋮</span>
              <h3>${escapeHtml(proj.name || 'New Project')}</h3>
            </div>
            <div class="btn-group">
              <button class="btn btn-danger btn-sm" data-del="projects:${i}">Delete</button>
            </div>
          </div>
          <div class="form-grid">
            <div class="field full"><label>Project Name</label><input data-arr="projects.${i}.name" value="${escapeHtml(proj.name)}" /></div>
            <div class="field full"><label>Website URL</label><input data-arr="projects.${i}.link" value="${escapeHtml(proj.link)}" /></div>
            <div class="field full"><label>Android APK URL (optional)</label><input data-arr="projects.${i}.androidLink" value="${escapeHtml(proj.androidLink)}" /></div>
          </div>
          <div class="bullets-wrap">
            <div class="card-header" style="margin-bottom:4px;">
              <label style="font-size:11.5px;color:var(--muted);font-weight:600;">Project Highlights</label>
              <button class="btn btn-secondary btn-sm" data-add-bullet="projects.${i}">+ Add Bullet</button>
            </div>
            ${(proj.bullets || []).map((b, bi) => `
              <div class="bullet-row">
                <textarea data-bullet="projects.${i}.${bi}">${escapeHtml(b)}</textarea>
                <button class="icon-btn" data-del-bullet="projects.${i}.${bi}" title="Remove bullet">✕</button>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    `;
  } else if (tab === 'skills') {
    const items = r.skills || [];
    el.editorContent.innerHTML = `
      <div class="card-header">
        <h3>Technical Skills (${items.length} groups)</h3>
        <button class="btn btn-primary btn-sm" id="addSkillBtn">+ Add Skill Group</button>
      </div>
      ${items.map((sk, i) => `
        <div class="card" data-drag-kind="skills" data-drag-idx="${i}">
          <div class="card-header">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="drag-handle" data-handle-for="card" title="Drag to reorder">⋮⋮</span>
              <h3>${escapeHtml(sk.category || 'Skill Category')}</h3>
            </div>
            <div class="btn-group">
              <button class="btn btn-danger btn-sm" data-del="skills:${i}">Delete</button>
            </div>
          </div>
          <div class="form-grid">
            <div class="field"><label>Category Label</label><input data-arr="skills.${i}.category" value="${escapeHtml(sk.category)}" /></div>
            <div class="field full"><label>Skills (comma-separated)</label><textarea data-arr="skills.${i}.items" rows="2">${escapeHtml(sk.items)}</textarea></div>
          </div>
        </div>
      `).join('')}
    `;
  } else if (tab === 'education') {
    const edus = r.education || [];
    const certs = r.certifications || [];
    const achs = r.achievements || [];
    const showCerts = r.settings?.showCertifications !== false;
    const showAchs = r.settings?.showAchievements !== false;
    el.editorContent.innerHTML = `
      <div class="card-header">
        <h3>Education (${edus.length})</h3>
        <button class="btn btn-primary btn-sm" id="addEduBtn">+ Add Education</button>
      </div>
      ${edus.map((ed, i) => `
        <div class="card">
          <div class="card-header">
            <h3>${escapeHtml(ed.institution || 'Institution')}</h3>
            <button class="btn btn-danger btn-sm" data-del="education:${i}">Delete</button>
          </div>
          <div class="form-grid">
            <div class="field full"><label>Degree / Program</label><input data-arr="education.${i}.degree" value="${escapeHtml(ed.degree)}" /></div>
            <div class="field"><label>Institution</label><input data-arr="education.${i}.institution" value="${escapeHtml(ed.institution)}" /></div>
            <div class="field"><label>Location</label><input data-arr="education.${i}.location" value="${escapeHtml(ed.location)}" /></div>
            <div class="field"><label>Start Date</label><input data-arr="education.${i}.startDate" value="${escapeHtml(ed.startDate)}" /></div>
            <div class="field"><label>End Date</label><input data-arr="education.${i}.endDate" value="${escapeHtml(ed.endDate)}" /></div>
            <div class="field"><label>GPA / Percentage (optional)</label><input data-arr="education.${i}.gpa" value="${escapeHtml(ed.gpa)}" /></div>
            <div class="field full"><label>Coursework / Honors</label><input data-arr="education.${i}.details" value="${escapeHtml(ed.details)}" /></div>
          </div>
        </div>
      `).join('')}

      <div class="card-header" style="margin-top:18px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <h3>Achievements (${achs.length})</h3>
          <label class="toggle-label">
            <input type="checkbox" data-bind-bool="settings.showAchievements" ${showAchs ? 'checked' : ''} />
            Show section
          </label>
        </div>
        <button class="btn btn-primary btn-sm" id="addAchBtn">+ Add Achievement</button>
      </div>
      ${achs.map((a, i) => `
        <div class="card">
          <div class="card-header">
            <h3>${escapeHtml(a.title || 'Achievement')}</h3>
            <button class="btn btn-danger btn-sm" data-del="achievements:${i}">Delete</button>
          </div>
          <div class="form-grid">
            <div class="field"><label>Title / Award</label><input data-arr="achievements.${i}.title" value="${escapeHtml(a.title)}" /></div>
            <div class="field"><label>Date</label><input data-arr="achievements.${i}.date" value="${escapeHtml(a.date)}" /></div>
            <div class="field full"><label>Description</label><textarea data-arr="achievements.${i}.description" rows="2">${escapeHtml(a.description)}</textarea></div>
          </div>
        </div>
      `).join('')}

      <div class="card-header" style="margin-top:18px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <h3>Certifications (${certs.length})</h3>
          <label class="toggle-label">
            <input type="checkbox" data-bind-bool="settings.showCertifications" ${showCerts ? 'checked' : ''} />
            Show section
          </label>
        </div>
        <button class="btn btn-primary btn-sm" id="addCertBtn">+ Add Certification</button>
      </div>
      ${certs.map((c, i) => `
        <div class="card">
          <div class="card-header">
            <h3>${escapeHtml(c.name || 'Certification')}</h3>
            <button class="btn btn-danger btn-sm" data-del="certifications:${i}">Delete</button>
          </div>
          <div class="form-grid cols-3">
            <div class="field full"><label>Certification Name</label><input data-arr="certifications.${i}.name" value="${escapeHtml(c.name)}" /></div>
            <div class="field"><label>Issuer</label><input data-arr="certifications.${i}.issuer" value="${escapeHtml(c.issuer)}" /></div>
            <div class="field"><label>Year / Date</label><input data-arr="certifications.${i}.date" value="${escapeHtml(c.date)}" /></div>
          </div>
        </div>
      `).join('')}
    `;
  }
}

// --- LIVE HTML PAPER PREVIEW ---
function renderPaperPreview() {
  const r = state.resume;
  if (!r) return;
  const s = r.settings || {};
  const b = r.basics || {};

  const fontEntry = FONT_CATALOG.find((f) => f.id === (s.fontFamily || 'sourcesanspro')) || FONT_CATALOG[0];
  const lineSpacing = Number(s.lineSpacing) || 1.12;
  const pageClass = `resume-paper ${s.pageSize === 'letter' ? 'letter' : 'a4'} density-${s.density || 'normal'} ${s.accentColor === 'classic' ? 'classic-accent' : ''}`;
  const marginIn = s.margin ?? 0.45;
  const pdfBaseName = String(b.fullName || 'Resume')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Resume';
  if (el.directDownloadPdfLink) el.directDownloadPdfLink.download = `${pdfBaseName}.pdf`;
  const fontSizeStr = s.fontSize || '10pt';
  const lineHeightStr = String((lineSpacing * 1.18).toFixed(2));

  const showLabels = s.showContactLabels !== false;
  const wrapItem = (html) => `<span class="rp-contact-item">${html}</span>`;
  const toHref = (raw) => {
    const t = String(raw || '').trim();
    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
  };
  const makeLink = (raw, mode = 'web') => {
    const clean = String(raw || '').trim();
    let href = '';
    let attrs = '';
    if (mode === 'email') {
      href = `mailto:${clean}`;
    } else if (mode === 'tel') {
      href = `tel:${clean.replace(/[^\d+]/g, '')}`;
    } else if (mode === 'map') {
      href = `https://maps.google.com/?q=${encodeURIComponent(clean)}`;
      attrs = ' target="_blank" rel="noopener noreferrer"';
    } else {
      href = toHref(clean);
      attrs = ' target="_blank" rel="noopener noreferrer"';
    }
    return `<a href="${escapeHtml(href)}"${attrs}>${escapeHtml(clean)}</a>`;
  };

  const primaryContacts = [
    b.email ? wrapItem(showLabels ? `<strong>Email:</strong> ${makeLink(b.email, 'email')}` : makeLink(b.email, 'email')) : '',
    b.phone ? wrapItem(showLabels ? `<strong>Mobile:</strong> ${makeLink(b.phone, 'tel')}` : makeLink(b.phone, 'tel')) : ''
  ].filter(Boolean);

  const secondaryContacts = [
    b.location ? wrapItem(showLabels ? `<strong>Location:</strong> ${makeLink(b.location, 'map')}` : makeLink(b.location, 'map')) : '',
    b.linkedin ? wrapItem(showLabels ? `<strong>LinkedIn:</strong> ${makeLink(b.linkedin, 'web')}` : makeLink(b.linkedin, 'web')) : '',
    b.github ? wrapItem(showLabels ? `<strong>GitHub:</strong> ${makeLink(b.github, 'web')}` : makeLink(b.github, 'web')) : '',
    b.website ? wrapItem(showLabels ? `<strong>Portfolio:</strong> ${makeLink(b.website, 'web')}` : makeLink(b.website, 'web')) : ''
  ].filter(Boolean);

  const secondaryLinesHtml = [];
  for (let i = 0; i < secondaryContacts.length; i += 2) {
    secondaryLinesHtml.push(
      `<div class="rp-contact-line">${secondaryContacts.slice(i, i + 2).join('<span class="rp-sep">|</span>')}</div>`
    );
  }

  const contactLinesHtml = [
    primaryContacts.length ? `<div class="rp-contact-line">${primaryContacts.join('<span class="rp-sep">|</span>')}</div>` : '',
    ...secondaryLinesHtml
  ].filter(Boolean).join('');

  const headerHtml = `
    <header class="rp-header ${s.headerAlign === 'left' ? 'left' : ''} ${s.accentColor !== 'classic' ? 'navy-links' : ''}">
      <h1 class="rp-name">${escapeHtml(b.fullName || 'Your Name')}</h1>
      ${b.headline ? `<div class="rp-headline">${escapeHtml(b.headline)}</div>` : ''}
      <div class="rp-contact">${contactLinesHtml}</div>
    </header>
  `;

  // Build atomic section blocks so A4 sheets paginate accurately without orphaned headings
  const sectionGroups = [];
  const order = s.sectionOrder || ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'];

  for (const key of order) {
    if (key === 'summary' && s.showSummary !== false && (r.summary || '').trim()) {
      sectionGroups.push({
        title: 'Professional Summary',
        items: [`<div>${escapeHtml(r.summary)}</div>`],
        wrapTag: 'div'
      });
    }
    if (key === 'experience' && s.showExperience !== false && (r.experience || []).length) {
      const items = [];
      r.experience.forEach((e) => {
        const expHead = `
          <div class="rp-entry" style="margin-bottom:4px;">
            <div class="rp-row"><span class="rp-bold">${escapeHtml(e.role)}</span><span>${escapeHtml([e.startDate, e.endDate].filter(Boolean).join(' – '))}</span></div>
            <div class="rp-row"><span class="rp-italic">${escapeHtml(e.company)}</span><span class="rp-italic">${escapeHtml(e.location)}</span></div>
            ${(e.bullets || []).filter(Boolean).length ? `<ul class="rp-bullets">${e.bullets.filter(Boolean).map((bl) => `<li>${escapeHtml(bl)}</li>`).join('')}</ul>` : ''}
          </div>
        `;
        const subs = e.subProjects || [];
        if (subs.length > 0) {
          // Keep company header paired with its first project so it is never orphaned alone
          const firstSub = `
            <div class="rp-subproject">
              ${subs[0].name ? `<div class="rp-bold">${escapeHtml(subs[0].name)}</div>` : ''}
              ${(subs[0].bullets || []).filter(Boolean).length ? `<ul class="rp-bullets">${subs[0].bullets.filter(Boolean).map((bl) => `<li>${escapeHtml(bl)}</li>`).join('')}</ul>` : ''}
            </div>
          `;
          items.push(`${expHead}${firstSub}`);
          for (let si = 1; si < subs.length; si++) {
            const sp = subs[si];
            items.push(`
              <div class="rp-subproject">
                ${sp.name ? `<div class="rp-bold">${escapeHtml(sp.name)}</div>` : ''}
                ${(sp.bullets || []).filter(Boolean).length ? `<ul class="rp-bullets">${sp.bullets.filter(Boolean).map((bl) => `<li>${escapeHtml(bl)}</li>`).join('')}</ul>` : ''}
              </div>
            `);
          }
        } else {
          items.push(expHead);
        }
      });
      sectionGroups.push({ title: 'Experience', items, wrapTag: 'div' });
    }
    if (key === 'projects' && s.showProjects !== false && (r.projects || []).length) {
      sectionGroups.push({
        title: 'Personal Projects',
        items: r.projects.map((p) => {
          const projBullets = (p.bullets || []).filter(Boolean).map((bl) => `<li>${escapeHtml(bl)}</li>`);
          const linkParts = [];
          if ((p.link || '').trim()) {
            const cleanLink = String(p.link).trim();
            linkParts.push(`<span class="rp-bold">Live:</span> <a href="${escapeHtml(toHref(cleanLink))}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;text-decoration:underline;">${escapeHtml(cleanLink)}</a>`);
          }
          if ((p.androidLink || '').trim()) {
            const cleanApk = String(p.androidLink).trim();
            linkParts.push(`<span class="rp-bold">Android:</span> <a href="${escapeHtml(toHref(cleanApk))}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;text-decoration:underline;">Download APK</a>`);
          }
          if (linkParts.length) {
            projBullets.push(`<li>${linkParts.join('<span class="rp-sep"> | </span>')}</li>`);
          }
          return `
          <div class="rp-entry">
            <div class="rp-row">
              <span>
                <span class="rp-bold">${escapeHtml(p.name)}</span>
                ${p.techStack ? ` | <span class="rp-italic">${escapeHtml(p.techStack)}</span>` : ''}
              </span>
              <span>${escapeHtml(p.date)}</span>
            </div>
            ${projBullets.length ? `<ul class="rp-bullets">${projBullets.join('')}</ul>` : ''}
          </div>
        `;
        }),
        wrapTag: 'div'
      });
    }
    if (key === 'skills' && s.showSkills !== false && (r.skills || []).length) {
      sectionGroups.push({
        title: 'Skills',
        items: r.skills.map((sk) => `<li><span class="rp-bold">${escapeHtml(sk.category)}:</span> ${escapeHtml(sk.items)}</li>`),
        wrapTag: 'ul',
        wrapClass: 'rp-skills-list'
      });
    }
    if (key === 'education' && s.showEducation !== false && (r.education || []).length) {
      sectionGroups.push({
        title: 'Education',
        items: r.education.map((ed) => `
          <div class="rp-entry">
            <div class="rp-row"><span class="rp-bold">${escapeHtml(ed.degree)}</span><span>${escapeHtml([ed.startDate, ed.endDate].filter(Boolean).join(' – '))}</span></div>
            <div class="rp-row">
              <span class="rp-italic">${escapeHtml([ed.institution, ed.location].filter(Boolean).join(', '))}</span>
              ${ed.gpa ? `<span class="rp-bold">${/%/.test(ed.gpa) ? 'Score' : 'GPA'}: ${escapeHtml(ed.gpa)}</span>` : ''}
            </div>
            ${ed.details ? `<div style="font-size:0.92em;margin-top:2px;">${escapeHtml(ed.details)}</div>` : ''}
          </div>
        `),
        wrapTag: 'div'
      });
    }
    if (key === 'certifications' && s.showCertifications !== false && (r.certifications || []).length) {
      sectionGroups.push({
        title: 'Certifications',
        items: r.certifications.map((c) => `<li><span class="rp-bold">${escapeHtml(c.name)}</span>${c.issuer ? ` – ${escapeHtml(c.issuer)}` : ''}${c.date ? ` (${escapeHtml(c.date)})` : ''}</li>`),
        wrapTag: 'ul',
        wrapClass: 'rp-bullets'
      });
    }
    if (key === 'achievements' && s.showAchievements !== false && (r.achievements || []).length) {
      sectionGroups.push({
        title: 'Achievements',
        items: r.achievements.map((a) => `<li>${a.title ? `<span class="rp-bold">${escapeHtml(a.title)}</span>` : ''}${a.date ? ` (${escapeHtml(a.date)})` : ''}${a.description ? ` – ${escapeHtml(a.description)}` : ''}</li>`),
        wrapTag: 'ul',
        wrapClass: 'rp-bullets'
      });
    }
  }

  // Offscreen measurement sheet using exact paper dimensions, font, and margins
  const measurer = document.createElement('article');
  measurer.className = pageClass;
  measurer.style.fontFamily = fontEntry.css;
  measurer.style.fontSize = fontSizeStr;
  measurer.style.lineHeight = lineHeightStr;
  measurer.style.padding = `${marginIn}in`;
  measurer.style.position = 'fixed';
  measurer.style.left = '-99999px';
  measurer.style.top = '0';
  measurer.style.visibility = 'hidden';
  document.body.appendChild(measurer);

  const cs = getComputedStyle(measurer);
  const maxPageContentH = measurer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  measurer.style.height = 'auto';

  function outerH(elNode) {
    const st = getComputedStyle(elNode);
    return elNode.offsetHeight + (parseFloat(st.marginTop) || 0) + (parseFloat(st.marginBottom) || 0);
  }

  const pages = [[]]; // array of HTML strings per page
  let usedH = 0;

  // Measure header on Page 1
  measurer.innerHTML = headerHtml;
  usedH += outerH(measurer.firstElementChild);

  const firstSecTopMargin = s.density === 'tight' ? 10 : s.density === 'spacious' ? 20 : 15;

  sectionGroups.forEach((sec) => {
    if (!sec.items.length) return;

    // Measure section title + first item together so a heading is never orphaned
    const wrapOpen = sec.wrapTag === 'ul' ? `<ul class="${sec.wrapClass || ''}">` : '<div>';
    const wrapClose = sec.wrapTag === 'ul' ? '</ul>' : '</div>';

    const measuredHeights = [];
    measurer.innerHTML = `<section class="rp-section"><h2 class="rp-section-title">${escapeHtml(sec.title)}</h2>${wrapOpen}${sec.items.join('')}${wrapClose}</section>`;
    const secEl = measurer.firstElementChild;
    const titleEl = secEl.querySelector('.rp-section-title');
    const listWrap = titleEl.nextElementSibling;
    const itemEls = Array.from(listWrap.children);
    const titleH = outerH(titleEl) + firstSecTopMargin;
    itemEls.forEach((child) => measuredHeights.push(outerH(child)));

    let openSectionHtml = [];
    let isFirstChunkOfSection = true;

    const flushChunk = () => {
      if (openSectionHtml.length > 0) {
        const headingPart = isFirstChunkOfSection
          ? `<h2 class="rp-section-title">${escapeHtml(sec.title)}</h2>`
          : '';
        const topStyle = pages[pages.length - 1].length === 0 ? ' style="margin-top:0;"' : '';
        pages[pages.length - 1].push(
          `<section class="rp-section"${topStyle}>${headingPart}${wrapOpen}${openSectionHtml.join('')}${wrapClose}</section>`
        );
        openSectionHtml = [];
        isFirstChunkOfSection = false;
      }
    };

    sec.items.forEach((itemHtml, idx) => {
      const itemH = measuredHeights[idx] || 20;
      const neededH = (openSectionHtml.length === 0 && isFirstChunkOfSection ? titleH : 0) + itemH;

      if (usedH + neededH > maxPageContentH && (pages[pages.length - 1].length > 0 || openSectionHtml.length > 0 || usedH > 120)) {
        flushChunk();
        pages.push([]);
        usedH = 0;
        if (isFirstChunkOfSection) {
          usedH += titleH;
        }
      } else if (openSectionHtml.length === 0 && isFirstChunkOfSection) {
        usedH += titleH;
      }

      openSectionHtml.push(itemHtml);
      usedH += itemH;
    });

    flushChunk();
  });

  measurer.remove();

  // Put header onto Page 1 and render all paginated A4 sheets
  if (pages[0]) {
    pages[0].unshift(headerHtml);
  }

  const totalPages = pages.length;
  if (el.previewFontMeta) {
    const sizeLabel = s.pageSize === 'letter' ? 'Letter' : 'A4';
    el.previewFontMeta.textContent = `Font: ${fontEntry.name} · ${fontSizeStr} · ${sizeLabel} (${totalPages} ${totalPages === 1 ? 'page' : 'pages'}) · ATS-safe`;
  }

  el.paperStage.innerHTML = pages.map((blocks, idx) => `
    <div class="paper-sheet-wrap">
      <div class="paper-page-pill no-print">Page ${idx + 1} of ${totalPages} (${s.pageSize === 'letter' ? 'Letter' : 'A4'})</div>
      <article class="${pageClass}" style="font-family:${fontEntry.css};font-size:${fontSizeStr};line-height:${lineHeightStr};padding:${marginIn}in;">
        ${blocks.join('')}
      </article>
    </div>
  `).join('');
}

// --- SYNC & PERSISTENCE ---
function scheduleSaveAndRefresh() {
  renderPaperPreview();
  el.saveStatus.textContent = 'Saving...';

  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(async () => {
    try {
      const data = await api('/api/resume', {
        method: 'POST',
        body: JSON.stringify({ resume: state.resume })
      });
      state.latexCode = data.latexCode;
      el.saveStatus.textContent = 'Saved locally';
      runAtsAnalysis();
    } catch (err) {
      el.saveStatus.textContent = 'Save error';
      showToast(err.message, true);
    }
  }, 260);
}

async function runAtsAnalysis() {
  if (!state.resume) return;
  try {
    const res = await api('/api/analyze-ats', {
      method: 'POST',
      body: JSON.stringify({
        resume: state.resume,
        latexCode: state.latexCode,
        jobDescription: el.jdInput.value,
        extractedPdfText: state.extractedPdfText
      })
    });
    renderAtsResults(res);
  } catch (err) {
    console.error('ATS analysis error:', err);
  }
}

function renderAtsResults(a) {
  el.headerAtsScore.textContent = a.overallScore;
  el.atsScoreBig.textContent = a.overallScore;

  const ringColor = a.overallScore >= 85 ? '#10b981' : a.overallScore >= 65 ? '#f59e0b' : '#ef4444';
  el.scoreRing.style.borderColor = ringColor;

  el.atsVerdictTitle.textContent =
    a.overallScore >= 85 ? 'Strong ATS Compatibility' :
    a.overallScore >= 65 ? 'Good — Room to Optimize' : 'Needs ATS Improvements';

  el.atsVerdictSub.textContent = a.jdAnalysis.hasJobDescription
    ? `Includes ${a.jdAnalysis.matchPercent}% keyword alignment with your target Job Description.`
    : 'Paste a Job Description on the right to calculate role-specific keyword matching.';

  el.atsMiniStats.innerHTML = `
    <span class="mini-stat">Words: ${a.wordCount}</span>
    <span class="mini-stat">Bullets: ${a.bulletCount}</span>
    <span class="mini-stat">Quantified: ${a.quantifiedBulletCount}/${a.bulletCount}</span>
    <span class="mini-stat">Strong Verbs: ${a.strongVerbBulletCount}/${a.bulletCount}</span>
  `;

  el.atsChecksList.innerHTML = a.checks.map((c) => `
    <div class="check-item">
      <div class="check-top">
        <span>${escapeHtml(c.label)}</span>
        <span class="${c.passed ? 'check-pass' : 'check-fail'}">${c.points}/${c.maxPoints}</span>
      </div>
      <div class="check-detail">${escapeHtml(c.detail)}</div>
    </div>
  `).join('');

  if (a.recommendations.length === 0) {
    el.atsRecommendations.innerHTML = '<li>All core ATS formatting and impact checks look great!</li>';
  } else {
    el.atsRecommendations.innerHTML = a.recommendations.map((rec) => `<li>${escapeHtml(rec)}</li>`).join('');
  }

  const pi = a.pdfIntegrity;
  el.pdfIntegrityBox.innerHTML = `
    <strong>PDF Text Layer Check:</strong>
    <span class="${pi.checked ? (pi.passed ? 'check-pass' : 'check-fail') : ''}">${escapeHtml(pi.message)}</span>
  `;

  if (a.jdAnalysis.hasJobDescription) {
    el.jdResultsCard.classList.remove('hidden');
    el.jdMatchPct.textContent = `${a.jdAnalysis.matchPercent}%`;
    el.matchedCount.textContent = a.jdAnalysis.matchedKeywords.length;
    el.missingCount.textContent = a.jdAnalysis.missingKeywords.length;
    el.matchedChips.innerHTML = a.jdAnalysis.matchedKeywords
      .map((k) => `<span class="chip chip-good">${escapeHtml(k)}</span>`).join('');
    el.missingChips.innerHTML = a.jdAnalysis.missingKeywords
      .map((k) => `<span class="chip chip-miss">${escapeHtml(k)}</span>`).join('') || '<span class="muted-small">None — great match!</span>';
  } else {
    el.jdResultsCard.classList.add('hidden');
  }
}

// --- COMPILE & DOWNLOAD ---
async function compileLatexToPdf({ triggerDownload = false } = {}) {
  const btn = el.recompileBtn2;
  const origText = btn ? btn.textContent : '';
  if (btn) {
    btn.textContent = 'Compiling LaTeX...';
    btn.disabled = true;
  }

  try {
    const result = await api('/api/compile-pdf', {
      method: 'POST',
      body: JSON.stringify({ resume: state.resume })
    });

    state.extractedPdfText = result.extractedPdfText || '';
    el.extractedPdfPre.textContent = state.extractedPdfText || '(PDF compiled, no text extracted)';

    el.pdfPlaceholder.classList.add('hidden');
    el.compiledPdfFrame.classList.remove('hidden');
    el.compiledPdfFrame.src = `${result.pdfUrl}&inline=1`;
    const pdfBaseName = String(state.resume?.basics?.fullName || 'Resume')
      .replace(/[<>:"/\\|?*\x00-\x1F]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Resume';
    el.directDownloadPdfLink.download = `${pdfBaseName}.pdf`;
    el.directDownloadPdfLink.classList.remove('disabled');
    el.compiledPdfMeta.textContent = `Compiled with ${result.compiler} · ${result.numPages} page(s) · PDF text layer verified`;

    switchRightTab('compiled-pdf');
    await runAtsAnalysis();
    showToast(`Compiled PDF via ${result.compiler} (${result.numPages} page).`);

    if (triggerDownload) {
      const a = document.createElement('a');
      a.href = '/api/download-pdf';
      a.download = `${pdfBaseName}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  } catch (err) {
    showToast(err.message, true);
  } finally {
    if (btn) {
      btn.textContent = origText;
      btn.disabled = false;
    }
  }
}

// --- EVENT WIRING ---
function setByPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]]) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

el.editorTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-editor-tab]');
  if (btn) switchEditorTab(btn.dataset.editorTab);
});

el.rightTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-right-tab]');
  if (btn) switchRightTab(btn.dataset.rightTab);
});

el.atsBadgeBtn.addEventListener('click', () => switchRightTab('ats'));

el.editorContent.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.bind) {
    setByPath(state.resume, t.dataset.bind, t.value);
    scheduleSaveAndRefresh();
  } else if (t.dataset.bindNum) {
    const val = parseFloat(t.value);
    if (!Number.isNaN(val)) {
      setByPath(state.resume, t.dataset.bindNum, val);
      scheduleSaveAndRefresh();
    }
  } else if (t.dataset.arr) {
    const [listKey, idxStr, field] = t.dataset.arr.split('.');
    state.resume[listKey][Number(idxStr)][field] = t.value;
    scheduleSaveAndRefresh();
  } else if (t.dataset.bullet) {
    const [listKey, idxStr, bIdxStr] = t.dataset.bullet.split('.');
    state.resume[listKey][Number(idxStr)].bullets[Number(bIdxStr)] = t.value;
    scheduleSaveAndRefresh();
  } else if (t.dataset.spName) {
    const [expIdx, spIdx] = t.dataset.spName.split('.').map(Number);
    state.resume.experience[expIdx].subProjects[spIdx].name = t.value;
    scheduleSaveAndRefresh();
  } else if (t.dataset.spBullet) {
    const [expIdx, spIdx, bIdx] = t.dataset.spBullet.split('.').map(Number);
    state.resume.experience[expIdx].subProjects[spIdx].bullets[bIdx] = t.value;
    scheduleSaveAndRefresh();
  }
});

el.editorContent.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.bindBool) {
    setByPath(state.resume, t.dataset.bindBool, t.checked);
    scheduleSaveAndRefresh();
  } else if (t.tagName === 'SELECT' && t.dataset.bindNum) {
    const val = parseFloat(t.value);
    if (!Number.isNaN(val)) {
      setByPath(state.resume, t.dataset.bindNum, val);
      scheduleSaveAndRefresh();
    }
  } else if (t.tagName === 'SELECT' && t.dataset.bind) {
    setByPath(state.resume, t.dataset.bind, t.value);
    scheduleSaveAndRefresh();
  }
});

el.editorContent.addEventListener('click', (e) => {
  const fontBtn = e.target.closest('[data-select-font]');
  if (fontBtn) {
    setByPath(state.resume, 'settings.fontFamily', fontBtn.dataset.selectFont);
    renderEditor();
    scheduleSaveAndRefresh();
    return;
  }

  const target = e.target.closest('button');
  if (!target) return;

  if (target.id === 'addExpBtn') {
    state.resume.experience.unshift({
      id: uid('exp'),
      role: 'Software Engineer',
      company: 'Company Name',
      location: 'City, State',
      startDate: 'Month Year',
      endDate: 'Present',
      bullets: ['Delivered key feature using ... resulting in ...% improvement.']
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.id === 'addProjBtn') {
    state.resume.projects.push({
      id: uid('proj'),
      name: 'New Project',
      techStack: 'TypeScript, React, Node.js',
      link: 'github.com/username/project',
      date: '2025',
      bullets: ['Built ... achieving ...']
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.id === 'addSkillBtn') {
    state.resume.skills.push({ id: uid('skill'), category: 'New Category', items: 'Skill 1, Skill 2' });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.id === 'addEduBtn') {
    state.resume.education.push({
      id: uid('edu'),
      degree: 'B.S. in Computer Science',
      institution: 'University Name',
      location: 'City, State',
      startDate: 'Aug 2020',
      endDate: 'May 2024',
      gpa: '',
      details: ''
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.id === 'addCertBtn') {
    state.resume.certifications = state.resume.certifications || [];
    state.resume.certifications.push({
      id: uid('cert'),
      name: 'Certification Name',
      issuer: 'Issuing Organization',
      date: '2025'
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.id === 'addAchBtn') {
    state.resume.achievements = state.resume.achievements || [];
    state.resume.achievements.push({
      id: uid('ach'),
      title: 'Achievement Title',
      date: '2025',
      description: 'Details of award or recognition.'
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.addSubproj !== undefined) {
    const expIdx = Number(target.dataset.addSubproj);
    state.resume.experience[expIdx].subProjects = state.resume.experience[expIdx].subProjects || [];
    state.resume.experience[expIdx].subProjects.push({
      id: uid('sp'),
      name: 'New Application',
      bullets: ['Built ...']
    });
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.delSp) {
    const [expIdx, spIdx] = target.dataset.delSp.split('.').map(Number);
    state.resume.experience[expIdx].subProjects.splice(spIdx, 1);
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.addSpBullet) {
    const [expIdx, spIdx] = target.dataset.addSpBullet.split('.').map(Number);
    state.resume.experience[expIdx].subProjects[spIdx].bullets.push('');
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.delSpBullet) {
    const [expIdx, spIdx, bIdx] = target.dataset.delSpBullet.split('.').map(Number);
    state.resume.experience[expIdx].subProjects[spIdx].bullets.splice(bIdx, 1);
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.del) {
    const [listKey, idxStr] = target.dataset.del.split(':');
    state.resume[listKey].splice(Number(idxStr), 1);
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.addBullet) {
    const [listKey, idxStr] = target.dataset.addBullet.split('.');
    state.resume[listKey][Number(idxStr)].bullets.push('');
    renderEditor();
    scheduleSaveAndRefresh();
  } else if (target.dataset.delBullet) {
    const [listKey, idxStr, bIdxStr] = target.dataset.delBullet.split('.');
    state.resume[listKey][Number(idxStr)].bullets.splice(Number(bIdxStr), 1);
    renderEditor();
    scheduleSaveAndRefresh();
  }
});

// --- DRAG & DROP REORDERING (SECTIONS, EXPERIENCE, SUB-PROJECTS, PROJECTS, SKILLS) ---
let dragCtx = null;

function clearDragStyles() {
  el.editorContent
    .querySelectorAll('.dragging, .drag-over-top, .drag-over-bottom')
    .forEach((node) => node.classList.remove('dragging', 'drag-over-top', 'drag-over-bottom'));
}

el.editorContent.addEventListener('mousedown', (e) => {
  const handle = e.target.closest('[data-handle-for="card"]');
  if (!handle) return;
  const card = handle.closest('[data-drag-kind]');
  if (card) card.draggable = true;
});

el.editorContent.addEventListener('mouseup', () => {
  el.editorContent.querySelectorAll('.card[draggable="true"]').forEach((c) => {
    c.draggable = false;
  });
});

el.editorContent.addEventListener('dragstart', (e) => {
  // Don't hijack clicks on checkboxes/inputs inside section-order-item
  if (e.target.closest('input, textarea, select, button')) {
    e.preventDefault();
    return;
  }
  const item = e.target.closest('[data-drag-kind]');
  if (!item) return;

  dragCtx = {
    kind: item.dataset.dragKind,
    fromIdx: Number(item.dataset.dragIdx)
  };
  item.classList.add('dragging');
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `${dragCtx.kind}:${dragCtx.fromIdx}`);
  }
});

el.editorContent.addEventListener('dragover', (e) => {
  if (!dragCtx) return;
  const target = e.target.closest('[data-drag-kind]');
  if (!target || target.dataset.dragKind !== dragCtx.kind) return;

  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';

  el.editorContent
    .querySelectorAll('.drag-over-top, .drag-over-bottom')
    .forEach((node) => {
      if (node !== target) node.classList.remove('drag-over-top', 'drag-over-bottom');
    });

  const rect = target.getBoundingClientRect();
  const after = e.clientY > rect.top + rect.height / 2;
  target.classList.toggle('drag-over-bottom', after);
  target.classList.toggle('drag-over-top', !after);
});

el.editorContent.addEventListener('dragleave', (e) => {
  const target = e.target.closest('[data-drag-kind]');
  if (target && !target.contains(e.relatedTarget)) {
    target.classList.remove('drag-over-top', 'drag-over-bottom');
  }
});

el.editorContent.addEventListener('drop', (e) => {
  if (!dragCtx) return;
  const target = e.target.closest('[data-drag-kind]');
  if (!target || target.dataset.dragKind !== dragCtx.kind) {
    clearDragStyles();
    dragCtx = null;
    return;
  }

  e.preventDefault();
  const rect = target.getBoundingClientRect();
  const after = e.clientY > rect.top + rect.height / 2;
  const fromIdx = dragCtx.fromIdx;
  const targetIdx = Number(target.dataset.dragIdx);
  let insertIdx = after ? targetIdx + 1 : targetIdx;
  if (fromIdx < insertIdx) insertIdx -= 1;

  if (fromIdx !== insertIdx) {
    if (dragCtx.kind === 'section') {
      const fullOrder = ['summary', 'experience', 'projects', 'skills', 'education', 'achievements', 'certifications'];
      const filteredSaved = Array.isArray(state.resume.settings.sectionOrder)
        ? state.resume.settings.sectionOrder.filter((k) => SECTION_META[k])
        : [];
      const cur = filteredSaved.length
        ? [...filteredSaved, ...fullOrder.filter((k) => !filteredSaved.includes(k))]
        : [...fullOrder];
      const [moved] = cur.splice(fromIdx, 1);
      cur.splice(insertIdx, 0, moved);
      state.resume.settings.sectionOrder = cur;
    } else if (dragCtx.kind.startsWith('subproj:')) {
      const expIdx = Number(dragCtx.kind.split(':')[1]);
      const arr = state.resume.experience[expIdx].subProjects;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(insertIdx, 0, moved);
    } else if (Array.isArray(state.resume[dragCtx.kind])) {
      const arr = state.resume[dragCtx.kind];
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(insertIdx, 0, moved);
    }
    renderEditor();
    scheduleSaveAndRefresh();
  }

  clearDragStyles();
  dragCtx = null;
});

el.editorContent.addEventListener('dragend', () => {
  clearDragStyles();
  el.editorContent.querySelectorAll('.card[draggable="true"]').forEach((c) => {
    c.draggable = false;
  });
  dragCtx = null;
});

el.recompileBtn2.addEventListener('click', () => compileLatexToPdf({ triggerDownload: false }));

el.runAtsBtn.addEventListener('click', () => {
  runAtsAnalysis();
  showToast('ATS & Job Description analysis updated.');
});

el.jdInput.addEventListener('input', () => {
  clearTimeout(state.atsTimer);
  state.atsTimer = setTimeout(runAtsAnalysis, 350);
});

el.exportJsonBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state.resume, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'resume_data.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported resume_data.json');
});

el.importJsonInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    state.resume = parsed;
    renderEditor();
    scheduleSaveAndRefresh();
    showToast('Imported resume JSON successfully!');
  } catch (err) {
    showToast('Invalid JSON file: ' + err.message, true);
  } finally {
    e.target.value = '';
  }
});

el.uploadPdfTestInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const pdfBase64 = btoa(bin);
    const data = await api('/api/analyze-pdf', {
      method: 'POST',
      body: JSON.stringify({
        pdfBase64,
        resume: state.resume,
        jobDescription: el.jdInput.value
      })
    });
    state.extractedPdfText = data.extractedPdfText || '';
    el.extractedPdfPre.textContent = state.extractedPdfText || '(No extractable text found — image-only PDF!)';
    renderAtsResults(data.analysis);
    showToast(`Parsed uploaded PDF (${data.numPages} page(s)).`);
  } catch (err) {
    showToast(err.message, true);
  } finally {
    e.target.value = '';
  }
});

// --- INIT ---
async function init() {
  try {
    const [statusData, resumeData] = await Promise.all([
      api('/api/status'),
      api('/api/resume')
    ]);

    state.compilerAvailable = statusData.compilerAvailable;
    state.compilerName = statusData.compiler;
    if (statusData.compilerAvailable) {
      el.compilerBadge.textContent = `LaTeX Ready (${statusData.compiler})`;
      el.compilerBadge.className = 'badge badge-ok';
    } else {
      el.compilerBadge.textContent = 'Browser PDF Ready (No TeX binary)';
      el.compilerBadge.className = 'badge badge-muted';
      el.recompileBtn2.title = 'Tectonic/pdflatex not detected; install Tectonic';
    }

    state.resume = resumeData.resume;
    state.latexCode = resumeData.latexCode;

    renderEditor();
    renderPaperPreview();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (state.resume) renderPaperPreview();
      });
    }
    await runAtsAnalysis();
  } catch (err) {
    showToast('Failed to initialize app: ' + err.message, true);
  }
}

init();

/**
 * ATS-Optimized LaTeX Resume Generator
 *
 * Design principles for maximum ATS parseability & uniform typography:
 * 1. Strict single-column linear reading flow (no sidebars, tables, or text boxes).
 * 2. Uniform font family across body, headings, links (\urlstyle{same}), and separators (\textbar{}).
 * 3. Standard Unicode mapping (\pdfgentounicode=1 under pdfTeX; native Unicode in XeTeX/Tectonic).
 * 4. Standard, universally recognized section headings.
 */

function escapeLatex(text) {
  if (text === null || text === undefined) return '';
  let str = String(text);

  str = str
    .replace(/\u2014/g, '---')
    .replace(/\u2013/g, '--')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, ' ')
    .replace(/\u2022/g, '-');

  return str
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/</g, '\\textless{}')
    .replace(/>/g, '\\textgreater{}');
}

function escapeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProto.replace(/%/g, '\\%').replace(/#/g, '\\#');
}

function formatTelUrl(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

function formatMapsUrl(location) {
  const q = encodeURIComponent(String(location || '').trim()).replace(/%20/g, '+');
  return q ? `https://maps.google.com/?q=${q.replace(/%/g, '\\%')}` : '';
}

function formatDateRange(startDate, endDate) {
  const s = (startDate || '').trim();
  const e = (endDate || '').trim();
  if (s && e) return `${escapeLatex(s)} -- ${escapeLatex(e)}`;
  if (s) return escapeLatex(s);
  if (e) return escapeLatex(e);
  return '';
}

function getSpacingConfig(density) {
  if (density === 'tight') {
    return { itemSep: '0.5pt', skillsItemSep: '0.75pt', topSep: '0.5pt', entryGap: '2.5pt', secBefore: '7.5pt', secAfter: '3pt' };
  }
  if (density === 'spacious') {
    return { itemSep: '2pt', skillsItemSep: '2.5pt', topSep: '2pt', entryGap: '6pt', secBefore: '15pt', secAfter: '6pt' };
  }
  return { itemSep: '1pt', skillsItemSep: '1.5pt', topSep: '1.5pt', entryGap: '4pt', secBefore: '11.25pt', secAfter: '4.5pt' };
}

function renderSummary(resume) {
  const text = (resume.summary || '').trim();
  if (!text || resume.settings?.showSummary === false) return '';
  return [
    '\\section*{Professional Summary}',
    `${escapeLatex(text)}`,
    ''
  ].join('\n');
}

function renderExperience(resume, spCfg) {
  const items = Array.isArray(resume.experience) ? resume.experience : [];
  if (items.length === 0 || resume.settings?.showExperience === false) return '';

  const lines = ['\\section*{Experience}'];
  items.forEach((exp, idx) => {
    const role = escapeLatex(exp.role || '');
    const company = escapeLatex(exp.company || '');
    const location = escapeLatex(exp.location || '');
    const dates = formatDateRange(exp.startDate, exp.endDate);

    lines.push(`\\needspace{5\\baselineskip}`);
    lines.push(`\\noindent\\textbf{${role}}${dates ? ` \\hfill ${dates}` : ''} \\\\`);
    lines.push(`\\textit{${company}}${location ? ` \\hfill \\textit{${location}}` : ''}\\par`);

    const bullets = (exp.bullets || []).map((b) => String(b).trim()).filter(Boolean);
    if (bullets.length > 0) {
      lines.push(`\\nopagebreak[4]`);
      lines.push(`\\begin{itemize}[leftmargin=0.16in, nosep, topsep=${spCfg.topSep}, partopsep=0pt, itemsep=${spCfg.itemSep}]`);
      bullets.forEach((b) => {
        lines.push(`  \\item ${escapeLatex(b)}`);
      });
      lines.push('\\end{itemize}');
    }

    const subProjects = Array.isArray(exp.subProjects) ? exp.subProjects : [];
    subProjects.forEach((sp, spIdx) => {
      const spName = escapeLatex((sp.name || '').trim());
      const spBullets = (sp.bullets || []).map((b) => String(b).trim()).filter(Boolean);
      const neededLines = Math.min(12, Math.max(4, 2 + spBullets.length * 2));
      if (spIdx > 0 || bullets.length > 0) {
        lines.push(`\\vspace{${spCfg.entryGap}}`);
      } else {
        lines.push(`\\vspace{${spCfg.topSep}}`);
      }
      lines.push(`\\needspace{${neededLines}\\baselineskip}`);
      if (spName) {
        lines.push(`\\noindent\\hspace*{0.16in}\\textbf{${spName}}\\par\\nopagebreak[4]`);
      }
      if (spBullets.length > 0) {
        lines.push(`\\begin{itemize}[leftmargin=0.32in, nosep, topsep=${spCfg.topSep}, partopsep=0pt, itemsep=${spCfg.itemSep}]`);
        spBullets.forEach((b) => {
          lines.push(`  \\item ${escapeLatex(b)}`);
        });
        lines.push('\\end{itemize}');
      }
    });

    if (idx < items.length - 1) {
      lines.push('\\vspace{6pt}');
    }
    lines.push('');
  });

  return lines.join('\n');
}

function renderProjects(resume, spCfg) {
  const items = Array.isArray(resume.projects) ? resume.projects : [];
  if (items.length === 0 || resume.settings?.showProjects === false) return '';

  const lines = ['\\section*{Personal Projects}'];
  items.forEach((proj, idx) => {
    const name = escapeLatex(proj.name || '');
    const tech = escapeLatex(proj.techStack || '');
    const date = escapeLatex(proj.date || '');
    const linkRaw = (proj.link || '').trim();
    const androidLinkRaw = (proj.androidLink || '').trim();

    let headerLeft = `\\textbf{${name}}`;
    if (tech) headerLeft += ` \\textbar{} \\emph{${tech}}`;

    lines.push(`\\needspace{4\\baselineskip}`);
    lines.push(`\\noindent ${headerLeft}${date ? ` \\hfill ${date}` : ''}\\par\\nopagebreak[4]`);

    const bullets = (proj.bullets || []).map((b) => String(b).trim()).filter(Boolean);
    if (bullets.length > 0 || linkRaw || androidLinkRaw) {
      lines.push(`\\begin{itemize}[leftmargin=0.16in, nosep, topsep=${spCfg.topSep}, partopsep=0pt, itemsep=${spCfg.itemSep}]`);
      bullets.forEach((b) => {
        lines.push(`  \\item ${escapeLatex(b)}`);
      });
      if (linkRaw || androidLinkRaw) {
        const linkParts = [];
        if (linkRaw) {
          linkParts.push(`\\textbf{Live:} \\href{${escapeUrl(linkRaw)}}{\\color{headlineblue}\\underline{${escapeLatex(linkRaw)}}}`);
        }
        if (androidLinkRaw) {
          linkParts.push(`\\textbf{Android:} \\href{${escapeUrl(androidLinkRaw)}}{\\color{headlineblue}\\underline{Download APK}}`);
        }
        lines.push(`  \\item ${linkParts.join(' {\\color{secrule}\\textbar{}} ')}`);
      }
      lines.push('\\end{itemize}');
    }
    if (idx < items.length - 1) {
      lines.push(`\\vspace{${spCfg.entryGap}}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

function renderSkills(resume, spCfg) {
  const items = Array.isArray(resume.skills) ? resume.skills : [];
  if (items.length === 0 || resume.settings?.showSkills === false) return '';

  const lines = ['\\section*{Skills}', `\\begin{itemize}[leftmargin=0pt, label={}, nosep, itemsep=${spCfg.skillsItemSep}]`];
  items.forEach((sk) => {
    const cat = escapeLatex((sk.category || '').trim());
    const val = escapeLatex((sk.items || '').trim());
    if (!cat && !val) return;
    if (cat) {
      lines.push(`  \\item \\textbf{${cat}:} ${val}`);
    } else {
      lines.push(`  \\item ${val}`);
    }
  });
  lines.push('\\end{itemize}', '');
  return lines.join('\n');
}

function renderEducation(resume, spCfg) {
  const items = Array.isArray(resume.education) ? resume.education : [];
  if (items.length === 0 || resume.settings?.showEducation === false) return '';

  const lines = ['\\section*{Education}'];
  items.forEach((edu, idx) => {
    const inst = escapeLatex(edu.institution || '');
    const degree = escapeLatex(edu.degree || '');
    const location = escapeLatex(edu.location || '');
    const dates = formatDateRange(edu.startDate, edu.endDate);
    const gpa = (edu.gpa || '').trim();
    const details = (edu.details || '').trim();

    const instLine = [inst, location].filter(Boolean).join(', ');
    const gpaLabel = gpa ? (/%/.test(gpa) ? `Score: ${escapeLatex(gpa)}` : `GPA: ${escapeLatex(gpa)}`) : '';

    lines.push(`\\needspace{3\\baselineskip}`);
    lines.push(`\\noindent\\textbf{${degree}}${dates ? ` \\hfill ${dates}` : ''} \\\\`);
    lines.push(`\\textit{${instLine}}${gpaLabel ? ` \\hfill \\textbf{${gpaLabel}}` : ''}\\par`);

    if (details) {
      lines.push(`\\small ${escapeLatex(details)}\\normalsize\\par`);
    }
    if (idx < items.length - 1) {
      lines.push(`\\vspace{${spCfg.entryGap}}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

function renderAchievements(resume, spCfg) {
  const items = Array.isArray(resume.achievements) ? resume.achievements : [];
  if (items.length === 0 || resume.settings?.showAchievements === false) return '';

  const lines = ['\\section*{Achievements}', `\\begin{itemize}[leftmargin=0.16in, nosep, itemsep=${spCfg.itemSep}]`];
  items.forEach((ach) => {
    const title = escapeLatex((ach.title || '').trim());
    const date = escapeLatex((ach.date || '').trim());
    const desc = escapeLatex((ach.description || '').trim());
    if (!title && !desc) return;
    let entry = title ? `\\textbf{${title}}` : '';
    if (date) entry += entry ? ` (${date})` : `\\textbf{${date}}`;
    if (desc) entry += entry ? ` -- ${desc}` : desc;
    lines.push(`  \\item ${entry}`);
  });
  lines.push('\\end{itemize}', '');
  return lines.join('\n');
}

function renderCertifications(resume, spCfg) {
  const items = Array.isArray(resume.certifications) ? resume.certifications : [];
  if (items.length === 0 || resume.settings?.showCertifications === false) return '';

  const lines = ['\\section*{Certifications}', `\\begin{itemize}[leftmargin=0.16in, nosep, itemsep=${spCfg.itemSep}]`];
  items.forEach((cert) => {
    const name = escapeLatex((cert.name || '').trim());
    const issuer = escapeLatex((cert.issuer || '').trim());
    const date = escapeLatex((cert.date || '').trim());
    if (!name) return;
    let entry = `\\textbf{${name}}`;
    if (issuer) entry += ` -- ${issuer}`;
    if (date) entry += ` (${date})`;
    lines.push(`  \\item ${entry}`);
  });
  lines.push('\\end{itemize}', '');
  return lines.join('\n');
}

function generateLatex(resume) {
  const settings = resume.settings || {};
  const pageSize = settings.pageSize === 'letter' ? 'letterpaper' : 'a4paper';
  const allowedFonts = ['10pt', '11pt', '12pt'];
  const fontSize = allowedFonts.includes(settings.fontSize) ? settings.fontSize : '10pt';
  const fontPackages = {
    sourcesanspro: '\\usepackage[default]{sourcesanspro}',
    carlito: '\\usepackage[sfdefault,lf]{carlito}',
    lato: '\\usepackage[default]{lato}',
    xcharter: '\\usepackage{XCharter}',
    lmodern: '\\usepackage{lmodern}'
  };
  const fontFamily = fontPackages[settings.fontFamily] ? settings.fontFamily : 'sourcesanspro';
  const fontPackageLine = fontPackages[fontFamily];

  const marginNum = Number(settings.margin);
  const margin = Number.isFinite(marginNum) && marginNum >= 0.3 && marginNum <= 1.0 ? marginNum : 0.45;

  const lineSpacingNum = Number(settings.lineSpacing);
  const lineSpacing = Number.isFinite(lineSpacingNum) && lineSpacingNum >= 0.95 && lineSpacingNum <= 1.4
    ? lineSpacingNum
    : 1.12;
  const latexLineSpread = ((lineSpacing * 1.18) / 1.2).toFixed(3);

  const spCfg = getSpacingConfig(settings.density || 'normal');
  const headerAlign = settings.headerAlign === 'left' ? 'flushleft' : 'center';
  const useNavyAccent = settings.accentColor !== 'classic';
  const showContactLabels = settings.showContactLabels !== false;

  const basics = resume.basics || {};
  const fullName = escapeLatex(basics.fullName || 'Your Name');
  const headline = escapeLatex(basics.headline || '');

  const primaryContacts = [];
  if (basics.email) {
    const e = String(basics.email).trim();
    const link = `\\href{mailto:${escapeLatex(e)}}{\\underline{${escapeLatex(e)}}}`;
    primaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{Email:} ${link}` : link}}`);
  }
  if (basics.phone) {
    const val = escapeLatex(basics.phone);
    const telHref = formatTelUrl(basics.phone);
    const link = telHref ? `\\href{${telHref}}{\\underline{${val}}}` : val;
    primaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{Mobile:} ${link}` : link}}`);
  }

  const secondaryContacts = [];
  if (basics.location) {
    const val = escapeLatex(basics.location);
    const mapsHref = formatMapsUrl(basics.location);
    const link = mapsHref ? `\\href{${mapsHref}}{\\underline{${val}}}` : val;
    secondaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{Location:} ${link}` : link}}`);
  }
  if (basics.linkedin) {
    const l = String(basics.linkedin).trim();
    const link = `\\href{${escapeUrl(l)}}{\\underline{${escapeLatex(l)}}}`;
    secondaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{LinkedIn:} ${link}` : link}}`);
  }
  if (basics.github) {
    const g = String(basics.github).trim();
    const link = `\\href{${escapeUrl(g)}}{\\underline{${escapeLatex(g)}}}`;
    secondaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{GitHub:} ${link}` : link}}`);
  }
  if (basics.website) {
    const w = String(basics.website).trim();
    const link = `\\href{${escapeUrl(w)}}{\\underline{${escapeLatex(w)}}}`;
    secondaryContacts.push(`\\mbox{${showContactLabels ? `\\textbf{Portfolio:} ${link}` : link}}`);
  }

  const contactLines = [];
  if (primaryContacts.length) contactLines.push(`{\\small ${primaryContacts.join(' {\\color{secrule}\\textbar{}} ')}}`);
  for (let i = 0; i < secondaryContacts.length; i += 2) {
    const chunk = secondaryContacts.slice(i, i + 2);
    contactLines.push(`{\\small ${chunk.join(' {\\color{secrule}\\textbar{}} ')}}`);
  }

  const sectionRenderers = {
    summary: renderSummary,
    experience: renderExperience,
    projects: renderProjects,
    skills: renderSkills,
    education: renderEducation,
    certifications: renderCertifications,
    achievements: renderAchievements
  };

  const defaultOrder = ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'];
  const order = Array.isArray(settings.sectionOrder) && settings.sectionOrder.length > 0
    ? settings.sectionOrder
    : defaultOrder;

  const bodySections = order
    .map((key) => (sectionRenderers[key] ? sectionRenderers[key](resume, spCfg) : ''))
    .filter(Boolean)
    .join('\n');

  return `%-------------------------
% ATS-Friendly Resume in LaTeX
% Generated by ATS Resume Studio
% Font Family: ${fontFamily} | Compatible with Tectonic, pdfLaTeX, XeLaTeX, and Overleaf
%-------------------------

\\documentclass[${pageSize},${fontSize}]{article}

\\usepackage[${pageSize},margin=${margin}in]{geometry}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
${fontPackageLine}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{needspace}
\\usepackage{xcolor}
\\usepackage[hidelinks]{hyperref}
\\urlstyle{same}

\\definecolor{headlineblue}{HTML}{1D4ED8}
\\definecolor{secaccent}{HTML}{${useNavyAccent ? '1D4ED8' : '111827'}}
\\definecolor{secrule}{HTML}{${useNavyAccent ? 'CBD5E1' : '94A3B8'}}

% Ensure PDF text is cleanly extractable by ATS parsers under pdfTeX
\\ifdefined\\pdfgentounicode
  \\input{glyphtounicode}
  \\pdfgentounicode=1
\\fi

\\pagestyle{empty}
\\raggedright
\\raggedbottom
\\setlength{\\tabcolsep}{0in}
\\setlength{\\parindent}{0pt}
\\linespread{${latexLineSpread}}

% Uniform single-family bold uppercase section formatting with selectable section heading color
\\titleformat{\\section}
  {\\raggedright\\large\\bfseries\\color{secaccent}}
  {}{0em}{\\MakeUppercase}
  [{\\color{secrule}\\titlerule}]
\\titlespacing*{\\section}{0pt}{${spCfg.secBefore}}{${spCfg.secAfter}}

\\begin{document}

%---------- HEADER ----------
\\begin{${headerAlign}}
  {\\LARGE\\bfseries ${fullName}} \\\\[4pt]
  ${headline ? `{\\normalsize\\bfseries\\color{secaccent} ${headline}} \\\\[5pt]\n  ` : ''}${contactLines.join(' \\\\[2.5pt]\n  ')}
\\end{${headerAlign}}
\\vspace{-1.5pt}
{\\color{secaccent}\\hrule height 1.2pt}
\\vspace{-3pt}

${bodySections}
\\end{document}
`;
}

module.exports = { generateLatex, escapeLatex };

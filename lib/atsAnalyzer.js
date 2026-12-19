/**
 * ATS Resume Analyzer & Job Description Keyword Matcher
 * Evaluates structural ATS parseability, quantified impact, action verbs,
 * PDF text extraction integrity, and Job Description keyword alignment.
 */

const ACTION_VERBS = new Set([
  'accelerated', 'achieved', 'architected', 'automated', 'built', 'championed',
  'collaborated', 'consolidated', 'constructed', 'coordinated', 'created',
  'decreased', 'delivered', 'deployed', 'designed', 'developed', 'devised',
  'diagnosed', 'directed', 'drove', 'eliminated', 'enabled', 'engineered',
  'enhanced', 'established', 'evaluated', 'executed', 'expanded', 'expedited',
  'facilitated', 'formulated', 'founded', 'generated', 'governed', 'guided',
  'identified', 'implemented', 'improved', 'increased', 'influenced', 'initiated',
  'innovated', 'integrated', 'introduced', 'launched', 'led', 'leveraged',
  'maintained', 'managed', 'mentored', 'migrated', 'modernized', 'monitored',
  'negotiated', 'operated', 'optimized', 'orchestrated', 'organized', 'overhauled',
  'owned', 'partnered', 'pioneered', 'planned', 'prepared', 'presented',
  'prioritized', 'produced', 'programmed', 'proposed', 'published', 'rebuilt',
  'reconciled', 'redesigned', 'reduced', 'refactored', 'refined', 'remediated',
  'replaced', 'resolved', 'revamped', 'reviewed', 'scaled', 'secured', 'shipped',
  'simplified', 'solved', 'spearheaded', 'standardized', 'streamlined',
  'strengthened', 'structured', 'supervised', 'supported', 'sustained',
  'tested', 'trained', 'transformed', 'troubleshot', 'unified', 'upgraded',
  'validated', 'visualized'
]);

const WEAK_PHRASES = [
  'responsible for',
  'duties included',
  'worked on',
  'helped with',
  'assisted in',
  'tasked with',
  'hardworking',
  'team player',
  'go-getter',
  'synergy'
];

const STOPWORDS = new Set([
  'a', 'about', 'above', 'across', 'after', 'again', 'against', 'all', 'also',
  'am', 'an', 'and', 'any', 'are', 'as', 'at', 'be', 'because', 'been',
  'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'could',
  'did', 'do', 'does', 'doing', 'done', 'down', 'during', 'each', 'either',
  'else', 'enough', 'etc', 'even', 'every', 'few', 'for', 'from', 'further',
  'get', 'getting', 'give', 'go', 'good', 'great', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his',
  'how', 'however', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'just', 'keep', 'know', 'large', 'least', 'less', 'like', 'likely', 'made',
  'make', 'making', 'many', 'may', 'me', 'might', 'more', 'most', 'much',
  'must', 'my', 'myself', 'need', 'needs', 'new', 'next', 'no', 'nor', 'not',
  'now', 'of', 'off', 'often', 'on', 'once', 'one', 'only', 'or', 'other',
  'our', 'ours', 'ourselves', 'out', 'over', 'own', 'part', 'per', 'please',
  'plus', 'put', 'rather', 'really', 'right', 'same', 'see', 'several',
  'she', 'should', 'since', 'so', 'some', 'such', 'take', 'than', 'that',
  'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'though', 'through', 'to', 'too', 'under', 'until',
  'up', 'upon', 'us', 'use', 'used', 'using', 'very', 'via', 'want', 'was',
  'we', 'well', 'were', 'what', 'whatever', 'when', 'where', 'whether', 'which',
  'while', 'who', 'whom', 'whose', 'why', 'will', 'with', 'within', 'without',
  'would', 'you', 'your', 'yours', 'yourself', 'yourselves',
  // Common generic JD boilerplate words
  'ability', 'able', 'active', 'apply', 'based', 'benefits', 'best', 'build',
  'building', 'candidate', 'candidates', 'company', 'culture', 'day', 'degree',
  'demonstrated', 'dependable', 'description', 'desirable', 'desired', 'develop',
  'developing', 'different', 'driven', 'dynamic', 'effective', 'effectively',
  'employee', 'employees', 'employer', 'employment', 'ensure', 'environment',
  'equal', 'equivalent', 'essential', 'excellent', 'exciting', 'existing',
  'experience', 'experienced', 'fast', 'field', 'focus', 'focused', 'follow',
  'following', 'full', 'future', 'global', 'goal', 'goals', 'grow', 'growing',
  'growth', 'help', 'high', 'highly', 'ideal', 'ideally', 'impact', 'include',
  'includes', 'including', 'industry', 'join', 'job', 'key', 'knowledge',
  'leading', 'level', 'life', 'looking', 'maintain', 'maintaining', 'major',
  'manage', 'member', 'members', 'minimum', 'mission', 'month', 'months',
  'multiple', 'nice', 'opportunity', 'organization', 'paced', 'partner', 'people',
  'perform', 'position', 'preferred', 'problem', 'problems', 'process',
  'processes', 'product', 'products', 'professional', 'project', 'projects',
  'proven', 'provide', 'providing', 'qualifications', 'qualified', 'quality',
  'related', 'relevant', 'require', 'required', 'requirement', 'requirements',
  'responsibilities', 'responsibility', 'responsible', 'role', 'roles', 'seek',
  'seeking', 'senior', 'services', 'set', 'share', 'similar', 'skill', 'skills',
  'solution', 'solutions', 'someone', 'specific', 'stack', 'standard', 'standards',
  'status', 'strong', 'strongly', 'success', 'successful', 'support', 'supporting',
  'team', 'teams', 'technical', 'technologies', 'technology', 'time', 'together',
  'tool', 'tools', 'understand', 'understanding', 'various', 'vision', 'way',
  'work', 'working', 'world', 'write', 'written', 'year', 'years'
]);

const KNOWN_MULTIWORD_TERMS = [
  'ci/cd', 'rest api', 'rest apis', 'restful apis', 'system design', 'distributed systems',
  'machine learning', 'deep learning', 'data structures', 'unit testing', 'automated testing',
  'cloud native', 'micro services', 'microservices', 'event driven', 'event-driven',
  'github actions', 'gitlab ci', 'tailwind css', 'node.js', 'next.js', 'react.js',
  'vue.js', 'express.js', 'spring boot', 'sql server', 'apache kafka', 'google cloud',
  'amazon web services', 'azure devops', 'open telemetry', 'opentelemetry', 'c++', 'c#', '.net',
  'objective-c', 'ruby on rails', 'power bi', 'scikit-learn'
];

function flattenResumeToText(resume) {
  const parts = [];
  const b = resume.basics || {};
  parts.push(b.fullName, b.headline, b.location, b.phone, b.email, b.linkedin, b.github, b.website);
  if (resume.settings?.showSummary !== false) {
    parts.push('Professional Summary', resume.summary);
  }
  if (Array.isArray(resume.experience) && resume.experience.length) {
    parts.push('Experience');
    resume.experience.forEach((e) => {
      parts.push(e.role, e.company, e.location, e.startDate, e.endDate, ...(e.bullets || []));
      (e.subProjects || []).forEach((sp) => {
        parts.push(sp.name, ...(sp.bullets || []));
      });
    });
  }
  if (Array.isArray(resume.projects) && resume.projects.length) {
    parts.push('Projects');
    resume.projects.forEach((p) => {
      parts.push(p.name, p.techStack, p.link, p.date, ...(p.bullets || []));
    });
  }
  if (Array.isArray(resume.skills) && resume.skills.length) {
    parts.push('Skills');
    resume.skills.forEach((s) => parts.push(s.category, s.items));
  }
  if (Array.isArray(resume.education) && resume.education.length) {
    parts.push('Education');
    resume.education.forEach((ed) => {
      parts.push(ed.degree, ed.institution, ed.location, ed.startDate, ed.endDate, ed.gpa, ed.details);
    });
  }
  if (resume.settings?.showCertifications !== false && Array.isArray(resume.certifications) && resume.certifications.length) {
    parts.push('Certifications');
    resume.certifications.forEach((c) => parts.push(c.name, c.issuer, c.date));
  }
  if (resume.settings?.showAchievements !== false && Array.isArray(resume.achievements) && resume.achievements.length) {
    parts.push('Achievements');
    resume.achievements.forEach((a) => parts.push(a.title, a.date, a.description));
  }
  return parts.filter(Boolean).join('\n');
}

function collectBullets(resume) {
  const bullets = [];
  (resume.experience || []).forEach((e) => {
    (e.bullets || []).forEach((b) => {
      const trimmed = String(b || '').trim();
      if (trimmed) bullets.push({ source: `${e.role || 'Experience'} @ ${e.company || ''}`, text: trimmed });
    });
    (e.subProjects || []).forEach((sp) => {
      (sp.bullets || []).forEach((b) => {
        const trimmed = String(b || '').trim();
        if (trimmed) bullets.push({ source: `${sp.name || 'Subproject'} @ ${e.company || ''}`, text: trimmed });
      });
    });
  });
  (resume.projects || []).forEach((p) => {
    (p.bullets || []).forEach((b) => {
      const trimmed = String(b || '').trim();
      if (trimmed) bullets.push({ source: `Project: ${p.name || ''}`, text: trimmed });
    });
  });
  return bullets;
}

function extractKeywordsFromJD(jdText) {
  if (!jdText || !jdText.trim()) return [];
  const lower = jdText.toLowerCase();
  const freq = new Map();

  // 1. Capture known multi-word & special symbol terms first
  for (const phrase of KNOWN_MULTIWORD_TERMS) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'gi');
    const matches = lower.match(regex);
    if (matches && matches.length > 0) {
      freq.set(phrase, (freq.get(phrase) || 0) + matches.length + 2); // slight boost for multiword specificity
    }
  }

  // 2. Tokenize single words while preserving .js, c++, c#, ci/cd tokens
  const tokens = lower.match(/[a-z0-9][a-z0-9.+#/-]{1,30}/g) || [];
  for (const raw of tokens) {
    const token = raw.replace(/^[./-]+|[./-]+$/g, '');
    if (token.length < 2) continue;
    if (/^\d+$/.test(token)) continue;
    if (STOPWORDS.has(token)) continue;
    // Skip plain versions/numbers like "2024" or "5+"
    if (/^\d+[+]?$/.test(token)) continue;
    freq.set(token, (freq.get(token) || 0) + 1);
  }

  // Sort by frequency descending, limit to top 40 meaningful keywords
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 40)
    .map(([term, count]) => ({ term, count }));
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(haystackLower, term) {
  const escaped = escapeRegExp(term.toLowerCase());
  const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return regex.test(haystackLower);
}

function analyzeResume({ resume, latexCode = '', jobDescription = '', extractedPdfText = '' }) {
  const resumeText = flattenResumeToText(resume);
  const analysisText = (extractedPdfText && extractedPdfText.trim().length > 50)
    ? extractedPdfText
    : resumeText;
  const lowerText = analysisText.toLowerCase();
  const bullets = collectBullets(resume);

  const checks = [];

  // --- 1. Contact Info Parseability ---
  const b = resume.basics || {};
  const hasName = Boolean((b.fullName || '').trim());
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(b.email || '');
  const hasPhone = /\d{7,}/.test(String(b.phone || '').replace(/\D/g, ''));
  const hasLinks = Boolean((b.linkedin || '').trim() || (b.github || '').trim() || (b.website || '').trim());

  checks.push({
    id: 'contact',
    category: 'Parseability',
    label: 'Contact Information Complete',
    passed: hasName && hasEmail && hasPhone,
    points: (hasName ? 4 : 0) + (hasEmail ? 4 : 0) + (hasPhone ? 3 : 0) + (hasLinks ? 2 : 0),
    maxPoints: 13,
    detail: !hasEmail
      ? 'Add a valid email address so ATS parsers can identify your profile.'
      : !hasPhone
        ? 'Add a phone number with digits clearly formatted.'
        : hasLinks
          ? 'Name, email, phone, and profile links are cleanly structured.'
          : 'Consider adding LinkedIn or GitHub links.'
  });

  // --- 2. Standard ATS Section Headings ---
  const hasExp = (resume.experience || []).length > 0;
  const hasEdu = (resume.education || []).length > 0;
  const hasSkills = (resume.skills || []).length > 0;
  const sectionCount = [hasExp, hasEdu, hasSkills].filter(Boolean).length;
  checks.push({
    id: 'headings',
    category: 'Structure',
    label: 'Core ATS Sections Present (Experience, Skills, Education)',
    passed: sectionCount === 3,
    points: Math.round((sectionCount / 3) * 12),
    maxPoints: 12,
    detail: sectionCount === 3
      ? 'All core standard ATS sections are present.'
      : 'Ensure Experience, Technical Skills, and Education sections are populated.'
  });

  // --- 3. LaTeX ATS Safety Check ---
  let latexSafe = true;
  const latexWarnings = [];
  if (latexCode) {
    if (/\\includegraphics/i.test(latexCode)) {
      latexSafe = false;
      latexWarnings.push('Avoid images/photos (\\includegraphics); ATS cannot read text inside images.');
    }
    if (/\\begin\{(multicols|minipage)\}/i.test(latexCode)) {
      latexSafe = false;
      latexWarnings.push('Multi-column/minipage blocks can scramble reading order in older ATS parsers.');
    }
    if (!/pdfgentounicode/i.test(latexCode)) {
      latexWarnings.push('Include \\pdfgentounicode=1 for guaranteed Unicode copy/paste extraction.');
    }
  }
  checks.push({
    id: 'latex-safety',
    category: 'Format',
    label: 'Single-Column ATS-Safe Layout',
    passed: latexSafe && latexWarnings.length === 0,
    points: latexSafe ? (latexWarnings.length === 0 ? 10 : 8) : 4,
    maxPoints: 10,
    detail: latexWarnings.length > 0
      ? latexWarnings.join(' ')
      : 'Single-column linear layout with Unicode ToUnicode mapping enabled.'
  });

  // --- 4. Quantified Metrics in Bullets ---
  const metricRegex = /(\d+%|\$\d+|\d+[kKmMbB]\+?|\d+\+|\b\d+x\b|\b\d+\s*(ms|s|sec|seconds|hours|hrs|days|users|requests|events|reqs)\b)/i;
  const quantifiedBullets = bullets.filter((item) => metricRegex.test(item.text));
  const metricRatio = bullets.length > 0 ? quantifiedBullets.length / bullets.length : 0;
  const metricPoints = Math.min(18, Math.round(metricRatio * 24)); // >=75% quantified earns full 18 pts
  checks.push({
    id: 'metrics',
    category: 'Impact',
    label: `Quantified Achievements (${quantifiedBullets.length}/${bullets.length} bullets)`,
    passed: metricRatio >= 0.45,
    points: metricPoints,
    maxPoints: 18,
    detail: metricRatio >= 0.45
      ? `${Math.round(metricRatio * 100)}% of bullets include measurable numbers, percentages, or scale.`
      : 'Add numbers, percentages, latency/cost improvements, or user scale to more bullet points.'
  });

  // --- 5. Strong Action Verbs ---
  const strongVerbBullets = bullets.filter((item) => {
    const firstWord = item.text.toLowerCase().replace(/^[^a-z]+/, '').split(/\s+/)[0];
    return ACTION_VERBS.has(firstWord);
  });
  const verbRatio = bullets.length > 0 ? strongVerbBullets.length / bullets.length : 0;
  const verbPoints = Math.min(12, Math.round(verbRatio * 14));
  checks.push({
    id: 'verbs',
    category: 'Impact',
    label: `Strong Action Verbs (${strongVerbBullets.length}/${bullets.length} bullets)`,
    passed: verbRatio >= 0.7,
    points: verbPoints,
    maxPoints: 12,
    detail: verbRatio >= 0.7
      ? 'Bullets consistently open with strong impact verbs.'
      : 'Start every bullet with a strong past/present action verb (e.g., Architected, Reduced, Automated).'
  });

  // --- 6. Weak / Cliché Phrases Check ---
  const foundWeak = WEAK_PHRASES.filter((phrase) => lowerText.includes(phrase));
  checks.push({
    id: 'cliches',
    category: 'Clarity',
    label: 'No Weak Filler Phrases',
    passed: foundWeak.length === 0,
    points: foundWeak.length === 0 ? 5 : Math.max(0, 5 - foundWeak.length * 2),
    maxPoints: 5,
    detail: foundWeak.length === 0
      ? 'Zero passive filler phrases detected.'
      : `Replace weak phrasing (${foundWeak.join(', ')}) with direct action verbs.`
  });

  // --- 7. Word Count / Length Balance ---
  const words = resumeText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const idealLength = wordCount >= 260 && wordCount <= 950;
  const lengthPoints = idealLength ? 10 : (wordCount >= 180 && wordCount <= 1150 ? 7 : 3);
  checks.push({
    id: 'length',
    category: 'Density',
    label: `Resume Length & Density (${wordCount} words)`,
    passed: idealLength,
    points: lengthPoints,
    maxPoints: 10,
    detail: wordCount < 260
      ? 'Resume is sparse; add more technical detail and measurable outcomes (aim for 350–800 words).'
      : wordCount > 950
        ? 'Resume is dense; consider tightening bullets to keep it crisp across 1–2 pages.'
        : 'Ideal word density for a crisp, scannable 1–2 page ATS resume.'
  });

  // --- 8. Extracted PDF Integrity Check (when PDF has been compiled/uploaded) ---
  let pdfIntegrity = null;
  if (extractedPdfText && extractedPdfText.trim().length > 0) {
    const hasReplacementChar = /\uFFFD/.test(extractedPdfText);
    const pdfLower = extractedPdfText.toLowerCase();
    const nameFound = !b.fullName || b.fullName.trim().split(/\s+/).every((part) => pdfLower.includes(part.toLowerCase()));
    const emailFound = !b.email || pdfLower.includes(b.email.trim().toLowerCase());
    const pdfWords = extractedPdfText.trim().split(/\s+/).filter(Boolean).length;

    const passedPdf = !hasReplacementChar && nameFound && emailFound && pdfWords > 40;
    pdfIntegrity = {
      checked: true,
      passed: passedPdf,
      pdfWordCount: pdfWords,
      nameFound,
      emailFound,
      hasReplacementChar,
      message: passedPdf
        ? `PDF text extraction verified cleanly (${pdfWords} readable words, name & email intact, zero garbled glyphs).`
        : 'PDF extraction flagged potential readability issues—review the Extracted PDF Text tab.'
    };
  } else {
    pdfIntegrity = {
      checked: false,
      passed: null,
      message: 'Compile PDF to run live PDF text-layer verification.'
    };
  }

  // --- 9. Job Description Keyword Matching ---
  const jdKeywords = extractKeywordsFromJD(jobDescription);
  let matchedKeywords = [];
  let missingKeywords = [];
  let jdMatchPercent = null;
  let jdPoints = 0;
  const maxBasePoints = checks.reduce((sum, c) => sum + c.maxPoints, 0); // 80
  const basePoints = checks.reduce((sum, c) => sum + c.points, 0);

  let overallScore = 0;
  if (jdKeywords.length > 0) {
    jdKeywords.forEach((kw) => {
      if (containsTerm(lowerText, kw.term)) {
        matchedKeywords.push(kw.term);
      } else {
        missingKeywords.push(kw.term);
      }
    });
    jdMatchPercent = Math.round((matchedKeywords.length / jdKeywords.length) * 100);
    jdPoints = Math.round((jdMatchPercent / 100) * 20);
    overallScore = Math.min(100, Math.round(((basePoints + jdPoints) / (maxBasePoints + 20)) * 100));
  } else {
    overallScore = Math.min(100, Math.round((basePoints / maxBasePoints) * 100));
  }

  // Build prioritized recommendations
  const recommendations = [];
  checks.filter((c) => !c.passed).forEach((c) => recommendations.push(c.detail));
  if (jdKeywords.length > 0 && missingKeywords.length > 0) {
    recommendations.push(
      `Target JD keywords missing from your resume: ${missingKeywords.slice(0, 10).join(', ')}. Add truthful matches to Technical Skills or Experience bullets.`
    );
  }
  const longBullets = bullets.filter((bl) => bl.text.split(/\s+/).length > 42);
  if (longBullets.length > 0) {
    recommendations.push(
      `${longBullets.length} bullet(s) exceed 42 words; tighten them to 1–2 crisp lines for faster recruiter & ATS scanning.`
    );
  }

  return {
    overallScore,
    wordCount,
    bulletCount: bullets.length,
    quantifiedBulletCount: quantifiedBullets.length,
    strongVerbBulletCount: strongVerbBullets.length,
    checks,
    pdfIntegrity,
    jdAnalysis: {
      hasJobDescription: jdKeywords.length > 0,
      totalKeywords: jdKeywords.length,
      matchPercent: jdMatchPercent,
      matchedKeywords,
      missingKeywords
    },
    recommendations
  };
}

module.exports = { analyzeResume, flattenResumeToText, extractKeywordsFromJD };

const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_RESUME } = require('../data/sampleResume');
const { generateLatex, escapeLatex } = require('../lib/latexGenerator');
const { analyzeResume, extractKeywordsFromJD } = require('../lib/atsAnalyzer');

test('escapeLatex escapes special LaTeX characters safely', () => {
  const input = 'C# & .NET 100% $50K #1_dev {core} ~ ^ <tag>';
  const escaped = escapeLatex(input);
  assert.match(escaped, /\\&/);
  assert.match(escaped, /\\%/);
  assert.match(escaped, /\\\$/);
  assert.match(escaped, /\\#/);
  assert.match(escaped, /\\_/);
  assert.match(escaped, /\\\{core\\\}/);
});

test('generateLatex builds single-column ATS-safe LaTeX document with uniform selected font', () => {
  const tex = generateLatex(DEFAULT_RESUME);
  assert.match(tex, /\\documentclass\[a4paper,10pt\]\{article\}/);
  assert.match(tex, /\\usepackage\[default\]\{sourcesanspro\}/);
  assert.match(tex, /\\urlstyle\{same\}/);
  assert.match(tex, /\\href\{mailto:/);
  assert.match(tex, /\\href\{tel:/);
  assert.match(tex, /\\href\{https:\/\/maps\.google\.com\/\?q=/);
  assert.match(tex, /\\textbar\{\}/);
  assert.doesNotMatch(tex, /\$\|\$/);
  assert.match(tex, /\\pdfgentounicode/);
  assert.match(tex, /\\section\*\{Experience\}/);
  assert.match(tex, /\\section\*\{Skills\}/);
  assert.match(tex, /\\section\*\{Education\}/);
  assert.match(tex, /\\usepackage\{needspace\}/);
  assert.doesNotMatch(tex, /\\includegraphics/);
  assert.doesNotMatch(tex, /\\begin\{multicols\}/);

  const subProjectTex = generateLatex({
    ...DEFAULT_RESUME,
    experience: [
      {
        role: 'Mobile App Developer',
        company: 'Acme Labs',
        location: 'Chennai',
        startDate: 'Nov 2023',
        endDate: 'Present',
        bullets: [],
        subProjects: [{ name: 'E-commerce Application', bullets: ['Built app'] }]
      }
    ]
  });
  assert.match(subProjectTex, /\\textit\{Acme Labs\} \\hfill \\textit\{Chennai\}\\par\n/);
  assert.match(subProjectTex, /\\hspace\*\{0\.16in\}\\textbf\{E-commerce Application\}\\par\\nopagebreak\[4\]/);

  const serifTex = generateLatex({ ...DEFAULT_RESUME, settings: { ...DEFAULT_RESUME.settings, fontFamily: 'xcharter' } });
  assert.match(serifTex, /\\usepackage\{XCharter\}/);

  const latoTex = generateLatex({ ...DEFAULT_RESUME, settings: { ...DEFAULT_RESUME.settings, fontFamily: 'lato' } });
  assert.match(latoTex, /\\usepackage\[default\]\{lato\}/);
});

test('extractKeywordsFromJD extracts technical terms and filters boilerplate', () => {
  const jd = 'We are seeking a Senior Engineer with TypeScript, React, Node.js, PostgreSQL, AWS, Docker, and CI/CD experience.';
  const kws = extractKeywordsFromJD(jd).map((k) => k.term);
  assert.ok(kws.includes('typescript'));
  assert.ok(kws.includes('react'));
  assert.ok(kws.includes('node.js'));
  assert.ok(kws.includes('postgresql'));
  assert.ok(kws.includes('aws'));
  assert.ok(kws.includes('docker'));
  assert.ok(kws.includes('ci/cd'));
  assert.ok(!kws.includes('seeking'));
  assert.ok(!kws.includes('experience'));
});

test('analyzeResume scores sample resume + JD match + PDF integrity accurately', () => {
  const tex = generateLatex(DEFAULT_RESUME);
  const fakeExtractedPdf = [
    DEFAULT_RESUME.basics.fullName,
    DEFAULT_RESUME.basics.email,
    'Experience Projects Technical Skills Education',
    'TypeScript React Node.js PostgreSQL AWS Docker Kafka Kubernetes Terraform'
  ].join('\n') + ' '.repeat(100) + 'word '.repeat(50);

  const result = analyzeResume({
    resume: DEFAULT_RESUME,
    latexCode: tex,
    jobDescription: 'Looking for TypeScript, React, Node.js, PostgreSQL, AWS, Docker, Kubernetes, Rust',
    extractedPdfText: fakeExtractedPdf
  });

  assert.ok(result.overallScore >= 85 && result.overallScore <= 100);
  assert.equal(result.pdfIntegrity.checked, true);
  assert.equal(result.pdfIntegrity.passed, true);
  assert.equal(result.jdAnalysis.hasJobDescription, true);
  assert.ok(result.jdAnalysis.matchedKeywords.includes('typescript'));
  assert.ok(result.jdAnalysis.missingKeywords.includes('rust'));
});

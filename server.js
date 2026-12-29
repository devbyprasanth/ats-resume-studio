const express = require('express');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { DEFAULT_RESUME } = require('./data/sampleResume');
function getGenerateLatex() {
  const modPath = require.resolve('./lib/latexGenerator');
  delete require.cache[modPath];
  return require('./lib/latexGenerator').generateLatex;
}
const { analyzeResume } = require('./lib/atsAnalyzer');

const app = express();
const PORT = Number(process.env.PORT) || 3456;

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const RESUME_FILE = path.join(DATA_DIR, 'resume.json');
const OUTPUT_DIR = path.join(ROOT_DIR, 'output');
const TOOLS_DIR = path.join(ROOT_DIR, 'tools');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TOOLS_DIR, { recursive: true });

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(ROOT_DIR, 'public')));

function loadSavedResume() {
  try {
    if (fs.existsSync(RESUME_FILE)) {
      const raw = fs.readFileSync(RESUME_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Failed to read saved resume.json, using default:', err.message);
  }
  return JSON.parse(JSON.stringify(DEFAULT_RESUME));
}

function saveResume(data) {
  fs.writeFileSync(RESUME_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function findCompiler() {
  const localTectonic = path.join(
    TOOLS_DIR,
    process.platform === 'win32' ? 'tectonic.exe' : 'tectonic'
  );
  if (fs.existsSync(localTectonic)) {
    return { name: 'tectonic', bin: localTectonic };
  }

  const candidates = ['tectonic', 'pdflatex', 'xelatex', 'lualatex'];
  const pathDirs = (process.env.PATH || '').split(path.delimiter);
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];

  for (const cmd of candidates) {
    for (const dir of pathDirs) {
      if (!dir) continue;
      for (const ext of exts) {
        const full = path.join(dir, cmd + ext);
        if (fs.existsSync(full)) {
          return { name: cmd, bin: full };
        }
      }
    }
  }
  return null;
}

function runProcess(bin, args, cwd, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { cwd, timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        const msg = [stderr, stdout, err.message].filter(Boolean).join('\n');
        return reject(new Error(msg));
      }
      resolve({ stdout, stderr });
    });
  });
}

async function extractTextFromPdfBuffer(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const uint8 = new Uint8Array(buffer);
  const loadingTask = pdfjs.getDocument({
    data: uint8,
    useWorkerFetch: false,
    isEvalSupported: false,
    verbosity: 0
  });
  const pdf = await loadingTask.promise;
  const pages = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const lines = [];
    let currentLine = [];
    let lastY = null;

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
        if (currentLine.length > 0) {
          lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
          currentLine = [];
        }
      }
      if (item.str) {
        currentLine.push(item.str);
      }
      if (item.hasEOL) {
        lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
        currentLine = [];
        lastY = null;
      } else if (y !== null) {
        lastY = y;
      }
    }
    if (currentLine.length > 0) {
      lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
    }
    pages.push(lines.filter(Boolean).join('\n'));
  }

  return {
    numPages: pdf.numPages,
    text: pages.join('\n\n--- PAGE BREAK ---\n\n').trim()
  };
}

// --- API ROUTES ---

app.get('/api/status', (_req, res) => {
  const compiler = findCompiler();
  const pdfPath = path.join(OUTPUT_DIR, 'resume.pdf');
  res.json({
    ok: true,
    compiler: compiler ? compiler.name : null,
    compilerAvailable: Boolean(compiler),
    hasCompiledPdf: fs.existsSync(pdfPath)
  });
});

app.get('/api/resume', (_req, res) => {
  const resume = loadSavedResume();
  const latexCode = getGenerateLatex()(resume);
  res.json({ resume, latexCode });
});

app.post('/api/resume', (req, res) => {
  try {
    const resume = req.body?.resume;
    if (!resume || typeof resume !== 'object') {
      return res.status(400).json({ error: 'Invalid resume payload' });
    }
    saveResume(resume);
    const latexCode = getGenerateLatex()(resume);
    res.json({ ok: true, resume, latexCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reset-sample', (_req, res) => {
  const fresh = JSON.parse(JSON.stringify(DEFAULT_RESUME));
  saveResume(fresh);
  res.json({ ok: true, resume: fresh, latexCode: getGenerateLatex()(fresh) });
});

app.post('/api/generate-tex', (req, res) => {
  try {
    const resume = req.body?.resume || loadSavedResume();
    const latexCode = getGenerateLatex()(resume);
    res.json({ latexCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function compileLatexToOutput(latexCode) {
  const compiler = findCompiler();
  if (!compiler) {
    throw new Error('No LaTeX compiler (tectonic, pdflatex, xelatex) found.');
  }

  const texPath = path.join(OUTPUT_DIR, 'resume.tex');
  const pdfPath = path.join(OUTPUT_DIR, 'resume.pdf');
  fs.writeFileSync(texPath, latexCode, 'utf8');

  let compileLog = '';
  if (compiler.name === 'tectonic') {
    const result = await runProcess(compiler.bin, ['--outdir', OUTPUT_DIR, texPath], OUTPUT_DIR, 180000);
    compileLog = [result.stdout, result.stderr].filter(Boolean).join('\n');
  } else {
    const result = await runProcess(
      compiler.bin,
      ['-interaction=nonstopmode', '-halt-on-error', '-output-directory', OUTPUT_DIR, texPath],
      OUTPUT_DIR,
      120000
    );
    compileLog = [result.stdout, result.stderr].filter(Boolean).join('\n');
  }

  if (!fs.existsSync(pdfPath)) {
    throw new Error('Compilation finished but resume.pdf was not produced.');
  }

  return { compiler: compiler.name, pdfPath, compileLog };
}

app.post('/api/compile-pdf', async (req, res) => {
  try {
    if (!findCompiler()) {
      return res.status(503).json({
        error: 'No LaTeX compiler (tectonic, pdflatex, xelatex) found. Use Browser ATS PDF Export or install Tectonic.'
      });
    }

    const resume = req.body?.resume;
    let latexCode = req.body?.latexCode;
    if (!latexCode && resume) {
      latexCode = getGenerateLatex()(resume);
    }
    if (!latexCode) {
      return res.status(400).json({ error: 'No LaTeX code or resume data provided.' });
    }

    if (resume) {
      saveResume(resume);
    }

    const { compiler, pdfPath, compileLog } = await compileLatexToOutput(latexCode);

    const pdfBuffer = fs.readFileSync(pdfPath);
    let extracted = { numPages: 0, text: '' };
    try {
      extracted = await extractTextFromPdfBuffer(pdfBuffer);
    } catch (extractErr) {
      console.warn('PDF text extraction warning:', extractErr.message);
    }

    res.json({
      ok: true,
      compiler,
      pdfUrl: `/api/download-pdf?t=${Date.now()}`,
      numPages: extracted.numPages,
      extractedPdfText: extracted.text,
      compileLog
    });
  } catch (err) {
    res.status(500).json({
      error: 'LaTeX compilation failed.',
      details: err.message
    });
  }
});

function getResumePdfFilename(resume) {
  const clean = String(resume?.basics?.fullName || 'Resume')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'Resume';
  return `${clean}.pdf`;
}

app.get('/api/download-pdf', (req, res) => {
  const pdfPath = path.join(OUTPUT_DIR, 'resume.pdf');
  if (!fs.existsSync(pdfPath)) {
    return res.status(404).json({ error: 'No compiled PDF yet. Click "Compile LaTeX PDF" first.' });
  }
  const resume = loadSavedResume();
  const filename = getResumePdfFilename(resume);

  if (req.query.inline === '1') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    return fs.createReadStream(pdfPath).pipe(res);
  }
  res.download(pdfPath, filename);
});

app.post('/api/analyze-ats', (req, res) => {
  try {
    const resume = req.body?.resume || loadSavedResume();
    const latexCode = req.body?.latexCode || getGenerateLatex()(resume);
    const jobDescription = req.body?.jobDescription || '';
    const extractedPdfText = req.body?.extractedPdfText || '';

    const analysis = analyzeResume({
      resume,
      latexCode,
      jobDescription,
      extractedPdfText
    });

    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/analyze-pdf', async (req, res) => {
  try {
    const base64 = req.body?.pdfBase64;
    if (!base64) {
      return res.status(400).json({ error: 'Missing pdfBase64 payload' });
    }
    const clean = base64.replace(/^data:application\/pdf;base64,/, '');
    const buffer = Buffer.from(clean, 'base64');
    const extracted = await extractTextFromPdfBuffer(buffer);
    const resume = req.body?.resume || loadSavedResume();
    const jobDescription = req.body?.jobDescription || '';
    const analysis = analyzeResume({
      resume,
      jobDescription,
      extractedPdfText: extracted.text
    });
    res.json({
      numPages: extracted.numPages,
      extractedPdfText: extracted.text,
      analysis
    });
  } catch (err) {
    res.status(500).json({ error: `Failed to parse PDF: ${err.message}` });
  }
});

app.listen(PORT, '127.0.0.1', () => {
  const compiler = findCompiler();
  console.log(`ATS Resume Studio running at http://127.0.0.1:${PORT}`);
  console.log(`LaTeX compiler detected: ${compiler ? `${compiler.name} (${compiler.bin})` : 'None (Browser PDF fallback ready)'}`);
});

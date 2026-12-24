# ATS Resume Studio (Vibe coding)

Interactive **ATS-friendly LaTeX Resume Builder**, **PDF Compiler**, and **ATS Resume & Job Description Analyzer**.

## Features
- **Structured Editor**: Edit contact info, summary, experience, projects, technical skills, education, and certifications. Reorder entries and bullets freely; changes auto-save locally to `data/resume.json`.
- **Live ATS-Safe LaTeX Generator**: Generates clean single-column LaTeX (`.tex`) compatible with **Tectonic**, **pdfLaTeX**, **XeLaTeX**, and **Overleaf** (includes `\pdfgentounicode=1` / Unicode ToUnicode mapping, zero multi-column tables or graphics).
- **Direct LaTeX Mode**: Toggle *Manual LaTeX Edit Mode* to tweak the `.tex` code directly and compile your custom `.tex` into a PDF.
- **PDF Export**:
  - **Compile & Download LaTeX PDF** via local `tectonic` (bundled in `tools/tectonic.exe`) or system TeX.
  - **Print / Save Browser PDF** for an instant clean, text-selectable single-column PDF fallback.
- **ATS Analyzer & PDF Text Layer Inspector**:
  - Scores format parseability, quantified impact metrics, action verbs, and word density.
  - Paste any **Job Description** to compute keyword match %, matched terms, and missing terms.
  - **What ATS Sees**: Extracts raw text directly from the generated PDF (or any uploaded `.pdf`) to verify clean reading order and zero garbled glyphs.

## Quick Start
Double-click `start.bat`, or run in PowerShell / Command Prompt:

```powershell
cd e:\Workspace\ats-resume-studio
node server.js
```

Then open `http://127.0.0.1:3456` in your browser.

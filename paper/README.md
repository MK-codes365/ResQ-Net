# ResQ-Net Research Paper Package (IEEE Format)

This directory contains the complete academic research paper for **ResQ-Net: A Hierarchical Dual-Modality Remote Sensing and Multi-Criteria Decision Framework for Disaster Survivor Localization and Dynamic Rescue Dispatch**, written in official **IEEE Two-Column Conference format**.

---

## Files Included

1. **`ResQ_Net_IEEE_Paper.tex`**  
   - Complete, standalone IEEE LaTeX document (`\documentclass[conference]{IEEEtran}`).
   - Contains all formal mathematical formulations, equations, algorithms, benchmark tables, and 18 academic citations.
   - Ready for one-click compilation on **Overleaf** or local **pdflatex**.

2. **`ResQ_Net_IEEE_Paper.md`**  
   - Markdown version with rendered tables, LaTeX formulas, and architecture flowcharts.
   - Ideal for instant reading in VS Code, exporting to PDF, or copying directly into **Microsoft Word** or **Google Docs**.

---

## 📐 IEEE Key Formatting Specifications (Strictly Enforced)

This paper is engineered to comply with the official **IEEE Conference Author Guidelines**:
- **Typography & Font:** **Times New Roman** for both body text and mathematical notation (`times` and `mathptmx`).
- **Body Font Size:** Exactly **10-point** (`10pt` specified in `\documentclass[10pt, conference, letterpaper]{IEEEtran}`).
- **Page Margins:** Exactly **0.625 inches (15.9 mm)** on left and right sides, **0.75 inches** top, and **1.0 inch** bottom via `geometry` package.
- **Citation Format:** Numbered citations in standard square brackets (`[1]`, `[2]--[4]`) via `cite` package.
- **Columns:** Standard IEEE **Two-Column** layout.
- **Embedded Visuals:** High-resolution multi-tier architecture diagram (`fig1.png`) included in the directory and referenced via `\includegraphics`.

---

## How to Compile & Submit

### Option 1: Overleaf (Recommended — No installation needed)
1. Go to [https://www.overleaf.com](https://www.overleaf.com) and create a free account.
2. Click **New Project** $\rightarrow$ **Blank Project** (name it `ResQ-Net Paper`).
3. Delete the default code and copy-paste the entire contents of `ResQ_Net_IEEE_Paper.tex`.
4. Click **Recompile**. Overleaf will generate the official two-column IEEE PDF ready to download and email to your teacher!

### Option 2: Compile Locally using LaTeX (Windows)
If you have MiKTeX or TeX Live installed:
```powershell
cd "d:\ResQ Net\paper"
pdflatex ResQ_Net_IEEE_Paper.tex
bibtex ResQ_Net_IEEE_Paper
pdflatex ResQ_Net_IEEE_Paper.tex
pdflatex ResQ_Net_IEEE_Paper.tex
```

### Option 3: Convert Markdown to Word (.docx) using Pandoc
```powershell
cd "d:\ResQ Net\paper"
pandoc ResQ_Net_IEEE_Paper.md -o ResQ_Net_IEEE_Paper.docx
```


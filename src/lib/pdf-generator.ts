import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { LENS_META, type Revelation } from '@/types/revelation';

const HEBREW_RANGE = /[\u0590-\u05FF]/;
const HEBREW_MARK = /[\u0591-\u05C7]/;

// Sanctuary-inspired print palette (crisp, heirloom vellum feel on white paper)
const COLORS = {
  ink: '#1d1813',
  secondary: '#453c31',
  muted: '#73685a',
  gold: '#916720',
  goldLight: '#dfd2b7',
  goldTint: '#f7f2e7',
  panelBg: '#f4efe4',
  tableHeader: '#ebe2d0',
  tableStripe: '#f9f6f0',
  rule: '#d8ccb7',
  hebrew: '#9b4b20',
  greek: '#29568a',
  aramaic: '#2b633f',
};

const FONT_DIR = path.join(process.cwd(), 'node_modules', 'dejavu-fonts-ttf', 'ttf');

export function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'revelation';
}

/**
 * Reverses a Hebrew/Aramaic token visually for PDFKit's LTR engine while keeping
 * niqqud / vowel-point combining marks glued immediately after their base letter.
 */
function reverseHebrewClusterString(token: string): string {
  const clusters: string[] = [];
  for (let i = 0; i < token.length; i++) {
    const ch = token[i];
    if (HEBREW_MARK.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1] += ch;
    } else {
      clusters.push(ch);
    }
  }
  return clusters.reverse().join('');
}

function formatRtlForPdf(text: string): string {
  if (!HEBREW_RANGE.test(text)) return text;
  // Split preserving whitespace and slashes
  const parts = text.split(/(\s+|\/)/);
  const hasAnyLatin = /[A-Za-z]/.test(text);
  const converted = parts.map((part) => {
    if (!HEBREW_RANGE.test(part)) return part;
    return reverseHebrewClusterString(part);
  });
  return hasAnyLatin ? converted.join('') : converted.reverse().join('');
}

function containsHebrew(text: string): boolean {
  return HEBREW_RANGE.test(text);
}

function drawGildedRule(doc: PDFKit.PDFDocument, width: number, y?: number) {
  const drawY = y ?? doc.y;
  const startX = doc.page.margins.left;
  doc
    .save()
    .moveTo(startX, drawY)
    .lineTo(startX + width, drawY)
    .lineWidth(0.75)
    .strokeColor(COLORS.goldLight)
    .stroke()
    .restore();
}

function ensureSpace(doc: PDFKit.PDFDocument, needed: number) {
  const bottomLimit = doc.page.height - doc.page.margins.bottom - 20;
  if (doc.y + needed > bottomLimit) {
    doc.addPage();
  }
}

function getLangColor(lang: string): string {
  if (lang === 'Hebrew') return COLORS.hebrew;
  if (lang === 'Aramaic') return COLORS.aramaic;
  return COLORS.greek;
}

/**
 * Renders a single string segment-aware so Hebrew/Aramaic inline words always
 * use DejaVuSans (which has full Hebrew glyphs + vowel marks) instead of Serif.
 */
function renderMixedLine(
  doc: PDFKit.PDFDocument,
  text: string,
  opts: {
    size: number;
    baseFont: 'Serif' | 'SerifBold' | 'SerifItalic';
    hebrewFont: 'Hebrew' | 'HebrewBold';
    color: string;
    width: number;
    align?: 'left' | 'center' | 'right';
    lineGap?: number;
  }
) {
  if (!containsHebrew(text)) {
    doc
      .font(opts.baseFont)
      .fontSize(opts.size)
      .fillColor(opts.color)
      .text(text, { width: opts.width, align: opts.align ?? 'left', lineGap: opts.lineGap ?? 2 });
    return;
  }

  // Inline Hebrew words inside English prose
  const chunks = text.split(/([\u0590-\u05FF][\u0590-\u05FF\u0591-\u05C7]*)/);
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;
    const isLast = i === chunks.length - 1;
    const isHeb = containsHebrew(chunk);
    doc
      .font(isHeb ? opts.hebrewFont : opts.baseFont)
      .fontSize(opts.size)
      .fillColor(opts.color)
      .text(isHeb ? reverseHebrewClusterString(chunk) : chunk, {
        width: opts.width,
        align: opts.align ?? 'left',
        lineGap: opts.lineGap ?? 2,
        continued: !isLast,
      });
  }
}

function renderCompendiumCover(doc: PDFKit.PDFDocument, revelations: Revelation[], contentWidth: number) {
  const left = doc.page.margins.left;

  // Decorative outer frame
  doc
    .save()
    .rect(34, 34, doc.page.width - 68, doc.page.height - 68)
    .lineWidth(0.9)
    .strokeColor(COLORS.goldLight)
    .stroke()
    .rect(40, 40, doc.page.width - 80, doc.page.height - 80)
    .lineWidth(0.4)
    .strokeColor(COLORS.rule)
    .stroke()
    .restore();

  doc.y = 185;
  doc
    .font('SerifItalic')
    .fontSize(13)
    .fillColor(COLORS.gold)
    .text('φανέρωσις  ·  Unveiling Hidden Scripture', left, doc.y, {
      width: contentWidth,
      align: 'center',
    });

  doc.moveDown(1.2);
  doc
    .font('SerifBold')
    .fontSize(42)
    .fillColor(COLORS.ink)
    .text('PHANEROSIS', left, doc.y, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 5,
    });

  doc.moveDown(0.5);
  doc
    .font('Serif')
    .fontSize(15)
    .fillColor(COLORS.gold)
    .text('The Complete Compendium of Unveiled Truths', left, doc.y, {
      width: contentWidth,
      align: 'center',
    });

  doc.moveDown(1.6);
  const midX = doc.page.width / 2;
  doc
    .save()
    .moveTo(midX - 95, doc.y)
    .lineTo(midX + 95, doc.y)
    .lineWidth(1)
    .strokeColor(COLORS.gold)
    .stroke()
    .restore();

  doc.moveDown(2.2);
  doc
    .font('SerifItalic')
    .fontSize(12)
    .fillColor(COLORS.secondary)
    .text(
      '“It is the glory of God to conceal a thing: but the honour of kings is to search out a matter.”',
      left + 36,
      doc.y,
      { width: contentWidth - 72, align: 'center', lineGap: 5 }
    );

  doc.moveDown(0.7);
  doc
    .font('SerifBold')
    .fontSize(10)
    .fillColor(COLORS.gold)
    .text('— PROVERBS 25:2', left, doc.y, { width: contentWidth, align: 'center', characterSpacing: 1.5 });

  doc.y = 590;
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc
    .font('Serif')
    .fontSize(10.5)
    .fillColor(COLORS.muted)
    .text(
      `${revelations.length} ${revelations.length === 1 ? 'Revelation' : 'Revelations'}  ·  Compiled ${dateLabel}`,
      left,
      doc.y,
      { width: contentWidth, align: 'center' }
    );

  // Table of Contents page
  doc.addPage();
  doc
    .font('Serif')
    .fontSize(9.5)
    .fillColor(COLORS.gold)
    .text('TABLE OF CONTENTS', left, doc.y, { width: contentWidth, characterSpacing: 2 });
  doc.moveDown(0.35);
  doc
    .font('SerifBold')
    .fontSize(22)
    .fillColor(COLORS.ink)
    .text('Unveiled Revelations', left, doc.y, { width: contentWidth });
  doc.moveDown(0.5);
  drawGildedRule(doc, contentWidth);
  doc.moveDown(1);

  revelations.forEach((rev, idx) => {
    ensureSpace(doc, 46);
    const y = doc.y;
    doc
      .font('SerifBold')
      .fontSize(11)
      .fillColor(COLORS.gold)
      .text(`${idx + 1}.`, left, y, { width: 28 });

    doc
      .font('SerifBold')
      .fontSize(11.5)
      .fillColor(COLORS.ink)
      .text(rev.title, left + 28, y, { width: contentWidth - 135 });

    doc
      .font('Serif')
      .fontSize(8.5)
      .fillColor(COLORS.muted)
      .text(LENS_META[rev.lens]?.shortLabel.toUpperCase() ?? rev.lens.toUpperCase(), left + contentWidth - 102, y + 2, {
        width: 102,
        align: 'right',
        characterSpacing: 0.6,
      });

    doc.moveDown(0.15);
    doc
      .font('SerifItalic')
      .fontSize(9)
      .fillColor(COLORS.secondary)
      .text(rev.subtitle, left + 28, doc.y, { width: contentWidth - 36 });
    doc.moveDown(0.7);
  });
}

function renderSingleRevelation(
  doc: PDFKit.PDFDocument,
  rev: Revelation,
  contentWidth: number,
  indexLabel?: string
) {
  const left = doc.page.margins.left;

  // Eyebrow meta
  const metaParts = [
    indexLabel,
    (LENS_META[rev.lens]?.label ?? rev.lens).toUpperCase(),
    `${rev.depthTier.toUpperCase()} DEPTH`,
    rev.languages.join(' · ').toUpperCase(),
    rev.modelLabel ? rev.modelLabel.toUpperCase() : null,
  ].filter(Boolean);

  doc
    .font('Serif')
    .fontSize(8)
    .fillColor(COLORS.gold)
    .text(metaParts.join('   •   '), left, doc.y, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 0.8,
    });

  doc.moveDown(0.6);

  // Title
  doc
    .font('SerifBold')
    .fontSize(25)
    .fillColor(COLORS.ink)
    .text(rev.title, left, doc.y, {
      width: contentWidth,
      align: 'center',
      lineGap: 3,
    });

  doc.moveDown(0.35);

  // Subtitle
  doc
    .font('Serif')
    .fontSize(11)
    .fillColor(COLORS.gold)
    .text(rev.subtitle, left, doc.y, {
      width: contentWidth,
      align: 'center',
      lineGap: 2,
    });

  doc.moveDown(0.9);

  // Epigraph
  doc
    .font('SerifItalic')
    .fontSize(12)
    .fillColor(COLORS.secondary)
    .text(`“${rev.epigraph}”`, left + 22, doc.y, {
      width: contentWidth - 44,
      align: 'center',
      lineGap: 3.5,
    });

  doc.moveDown(0.9);
  drawGildedRule(doc, contentWidth);
  doc.moveDown(0.8);

  // Summary
  renderMixedLine(doc, rev.summary, {
    size: 9.8,
    baseFont: 'Serif',
    hebrewFont: 'Hebrew',
    color: COLORS.secondary,
    width: contentWidth,
    lineGap: 3.5,
  });

  doc.moveDown(1.1);

  // Canonical Arc
  if (rev.canonArc.length > 0) {
    ensureSpace(doc, 72);
    doc
      .font('SerifBold')
      .fontSize(9)
      .fillColor(COLORS.gold)
      .text('CANONICAL ARC ACROSS SCRIPTURE', left, doc.y, {
        width: contentWidth,
        characterSpacing: 1.5,
      });
    doc.moveDown(0.45);

    rev.canonArc.forEach((anchor, i) => {
      ensureSpace(doc, 40);
      const startY = doc.y;
      doc
        .font('SerifBold')
        .fontSize(9)
        .fillColor(COLORS.ink)
        .text(`${i + 1}. ${anchor.reference} (${anchor.translation})`, left, startY, {
          width: contentWidth,
          continued: true,
        })
        .font('SerifItalic')
        .fillColor(COLORS.gold)
        .text(`  —  ${anchor.roleInWeave}`);
      doc
        .font('SerifItalic')
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text(`“${anchor.text}”`, left + 12, doc.y + 1, {
          width: contentWidth - 16,
          lineGap: 1.8,
        });
      doc.moveDown(0.35);
    });

    doc.moveDown(0.7);
  }

  // Original Language Lexicon
  if (rev.lexicon.length > 0) {
    ensureSpace(doc, 80);
    drawGildedRule(doc, contentWidth);
    doc.moveDown(0.7);
    doc
      .font('SerifBold')
      .fontSize(9)
      .fillColor(COLORS.gold)
      .text('HEBREW, GREEK & ARAMAIC WORD PICTURES', left, doc.y, {
        width: contentWidth,
        characterSpacing: 1.5,
      });
    doc.moveDown(0.5);

    rev.lexicon.forEach((lex) => {
      const langColor = getLangColor(lex.language);
      doc.font('Serif').fontSize(8.8);
      const bodyHeight = doc.heightOfString(lex.wordPicture, {
        width: contentWidth - 24,
        lineGap: 2,
      });
      const cardHeight = 46 + bodyHeight + 18;
      ensureSpace(doc, Math.min(cardHeight, 220));

      const boxY = doc.y;
      doc
        .save()
        .roundedRect(left, boxY, contentWidth, cardHeight, 4)
        .fillColor(COLORS.panelBg)
        .fill()
        .lineWidth(0.6)
        .strokeColor(COLORS.rule)
        .stroke()
        .restore();

      doc.y = boxY + 9;
      const wordText = containsHebrew(lex.word) ? formatRtlForPdf(lex.word) : lex.word;
      doc
        .font(containsHebrew(lex.word) ? 'HebrewBold' : 'SerifBold')
        .fontSize(13)
        .fillColor(langColor)
        .text(wordText, left + 12, doc.y, {
          width: contentWidth - 120,
        });

      doc
        .font('Serif')
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(`${lex.language.toUpperCase()}  •  ${lex.strongs}`, left + contentWidth - 132, boxY + 12, {
          width: 120,
          align: 'right',
        });

      doc
        .font('SerifItalic')
        .fontSize(9.2)
        .fillColor(COLORS.ink)
        .text(`${lex.transliteration} — ${lex.literalMeaning}`, left + 12, boxY + 29, {
          width: contentWidth - 24,
        });

      doc.y = boxY + 46;
      renderMixedLine(doc, lex.wordPicture, {
        size: 8.8,
        baseFont: 'Serif',
        hebrewFont: 'Hebrew',
        color: COLORS.secondary,
        width: contentWidth - 24,
        lineGap: 2,
      });
      // Adjust x back after continued line if needed
      doc.x = left + 12;
      doc
        .font('Serif')
        .fontSize(7.6)
        .fillColor(COLORS.muted)
        .text(`Key occurrences: ${lex.keyOccurrences.join(' · ')}`, left + 12, boxY + cardHeight - 15, {
          width: contentWidth - 24,
        });

      doc.x = left;
      doc.y = boxY + cardHeight + 9;
    });

    doc.moveDown(0.5);
  }

  // Movements
  rev.movements.forEach((m) => {
    ensureSpace(doc, 90);
    drawGildedRule(doc, contentWidth);
    doc.moveDown(0.7);

    doc
      .font('Serif')
      .fontSize(8)
      .fillColor(COLORS.gold)
      .text(`MOVEMENT ${m.number}`, left, doc.y, { characterSpacing: 1.8 });
    doc.moveDown(0.15);
    doc
      .font('SerifBold')
      .fontSize(15)
      .fillColor(COLORS.ink)
      .text(`${m.number}. ${m.heading}`, left, doc.y, { width: contentWidth, lineGap: 2 });
    doc.moveDown(0.45);

    const paras = m.narrative.split(/\n\n+/);
    paras.forEach((para) => {
      ensureSpace(doc, 38);
      doc.x = left;
      renderMixedLine(doc, para.trim(), {
        size: 9.8,
        baseFont: 'Serif',
        hebrewFont: 'Hebrew',
        color: COLORS.secondary,
        width: contentWidth,
        lineGap: 3.2,
      });
      doc.x = left;
      doc.moveDown(0.55);
    });

    // Scriptures
    m.scriptures.forEach((s) => {
      doc.font('SerifItalic').fontSize(9.3);
      const qH = doc.heightOfString(`“${s.quote}”`, {
        width: contentWidth - 26,
        lineGap: 2.2,
      });
      ensureSpace(doc, qH + 34);
      const qY = doc.y;
      doc
        .save()
        .rect(left, qY, contentWidth, qH + 22)
        .fillColor(COLORS.goldTint)
        .fill()
        .rect(left, qY, 2.5, qH + 22)
        .fillColor(COLORS.gold)
        .fill()
        .restore();

      doc
        .font('SerifItalic')
        .fontSize(9.3)
        .fillColor(COLORS.ink)
        .text(`“${s.quote}”`, left + 12, qY + 6, {
          width: contentWidth - 24,
          lineGap: 2.2,
        });
      doc
        .font('SerifBold')
        .fontSize(8)
        .fillColor(COLORS.gold)
        .text(`— ${s.reference}`, left + 12, qY + qH + 9, { width: contentWidth - 24 });

      doc.x = left;
      doc.y = qY + qH + 28;
    });

    // Original language spotlight
    if (m.originalLanguageSpotlight) {
      const sp = m.originalLanguageSpotlight;
      const langColor = getLangColor(sp.language);
      doc.font('Serif').fontSize(8.8);
      const sH = doc.heightOfString(sp.insight, { width: contentWidth - 24, lineGap: 2 });
      const boxH = sH + 38;
      ensureSpace(doc, boxH + 10);
      const sY = doc.y;
      doc
        .save()
        .roundedRect(left, sY, contentWidth, boxH, 4)
        .fillColor(COLORS.panelBg)
        .fill()
        .lineWidth(0.5)
        .strokeColor(langColor)
        .stroke()
        .restore();

      const spWord = containsHebrew(sp.word) ? formatRtlForPdf(sp.word) : sp.word;
      doc
        .font(containsHebrew(sp.word) ? 'HebrewBold' : 'SerifBold')
        .fontSize(11)
        .fillColor(langColor)
        .text(spWord, left + 12, sY + 8, { continued: true })
        .font('SerifItalic')
        .fontSize(9.2)
        .fillColor(COLORS.ink)
        .text(`   ${sp.transliteration}${sp.strongs ? `  (${sp.strongs})` : ''}`);

      doc.x = left + 12;
      doc.y = sY + 26;
      renderMixedLine(doc, sp.insight, {
        size: 8.8,
        baseFont: 'Serif',
        hebrewFont: 'Hebrew',
        color: COLORS.secondary,
        width: contentWidth - 24,
        lineGap: 2,
      });

      doc.x = left;
      doc.y = sY + boxH + 10;
    }

    // Comparison Table
    if (m.comparisonTable && m.comparisonTable.rows.length > 0) {
      const tbl = m.comparisonTable;
      const colW = contentWidth / 2;
      ensureSpace(doc, 72);

      // Table title banner
      const titleY = doc.y;
      doc
        .save()
        .rect(left, titleY, contentWidth, 20)
        .fillColor(COLORS.tableHeader)
        .fill()
        .restore();
      doc
        .font('SerifBold')
        .fontSize(8.5)
        .fillColor(COLORS.gold)
        .text(tbl.title.toUpperCase(), left + 8, titleY + 6, {
          width: contentWidth - 16,
          characterSpacing: 0.9,
        });
      doc.y = titleY + 20;

      // Headers
      const headY = doc.y;
      doc
        .save()
        .rect(left, headY, contentWidth, 20)
        .fillColor(COLORS.goldTint)
        .fill()
        .restore();
      doc
        .font('SerifBold')
        .fontSize(8.5)
        .fillColor(COLORS.ink)
        .text(tbl.leftHeader, left + 8, headY + 5, { width: colW - 14 })
        .text(tbl.rightHeader, left + colW + 8, headY + 5, { width: colW - 14 });
      doc.y = headY + 20;

      tbl.rows.forEach((row, rIdx) => {
        doc.font('Serif').fontSize(8.4);
        const lH = doc.heightOfString(row.left, { width: colW - 14, lineGap: 1.5 });
        const rH = doc.heightOfString(row.right, { width: colW - 14, lineGap: 1.5 });
        const rowH = Math.max(lH, rH) + 11;
        ensureSpace(doc, rowH);

        const rowY = doc.y;
        doc
          .save()
          .rect(left, rowY, contentWidth, rowH)
          .fillColor(rIdx % 2 === 0 ? COLORS.tableStripe : '#ffffff')
          .fill()
          .lineWidth(0.4)
          .strokeColor(COLORS.rule)
          .stroke()
          .restore();

        doc
          .font('Serif')
          .fontSize(8.4)
          .fillColor(COLORS.secondary)
          .text(row.left, left + 8, rowY + 5, { width: colW - 14, lineGap: 1.5 });
        doc
          .font('Serif')
          .fontSize(8.4)
          .fillColor(COLORS.ink)
          .text(row.right, left + colW + 8, rowY + 5, { width: colW - 14, lineGap: 1.5 });

        doc.x = left;
        doc.y = rowY + rowH;
      });

      doc.moveDown(0.65);
    }

    // Progression steps
    if (m.progressionSteps && m.progressionSteps.length > 0) {
      ensureSpace(doc, 45);
      m.progressionSteps.forEach((step, sIdx) => {
        ensureSpace(doc, 22);
        doc
          .font('SerifBold')
          .fontSize(8.8)
          .fillColor(COLORS.gold)
          .text(`${sIdx + 1}. `, left + 8, doc.y, { continued: true })
          .font('Serif')
          .fillColor(COLORS.secondary)
          .text(step, { width: contentWidth - 16, lineGap: 2 });
        doc.moveDown(0.2);
      });
      doc.moveDown(0.45);
    }

    // Key Takeaway
    ensureSpace(doc, 28);
    doc
      .font('SerifItalic')
      .fontSize(9.5)
      .fillColor(COLORS.gold)
      .text(`✦  ${m.keyTakeaway}`, left, doc.y, { width: contentWidth, lineGap: 2.2 });
    doc.moveDown(0.75);
  });

  // Epistemic Note
  if (rev.epistemicNote) {
    doc.font('SerifItalic').fontSize(8.3);
    const noteH = doc.heightOfString(rev.epistemicNote, { width: contentWidth - 20, lineGap: 1.8 });
    ensureSpace(doc, noteH + 26);
    const nY = doc.y;
    doc
      .save()
      .roundedRect(left, nY, contentWidth, noteH + 16, 4)
      .fillColor('#f4f2ee')
      .fill()
      .lineWidth(0.5)
      .strokeColor(COLORS.rule)
      .stroke()
      .restore();

    doc
      .font('SerifItalic')
      .fontSize(8.3)
      .fillColor(COLORS.muted)
      .text(rev.epistemicNote, left + 10, nY + 8, {
        width: contentWidth - 20,
        lineGap: 1.8,
      });
    doc.x = left;
    doc.y = nY + noteH + 26;
  }

  // Selah — Phanerosis Reflection
  const reflText = rev.phanerosisReflection.trim();
  doc.font('SerifItalic').fontSize(10);
  const reflH = doc.heightOfString(reflText, { width: contentWidth - 40, lineGap: 3.4 });
  ensureSpace(doc, Math.min(reflH + 56, 300));
  const rY = doc.y;
  const rBoxH = reflH + 46;
  doc
    .save()
    .roundedRect(left, rY, contentWidth, rBoxH, 6)
    .fillColor(COLORS.goldTint)
    .fill()
    .lineWidth(0.8)
    .strokeColor(COLORS.goldLight)
    .stroke()
    .restore();

  doc
    .font('SerifBold')
    .fontSize(8.5)
    .fillColor(COLORS.gold)
    .text('SELAH  ·  THINK ON THIS', left, rY + 13, {
      width: contentWidth,
      align: 'center',
      characterSpacing: 2,
    });

  doc
    .font('SerifItalic')
    .fontSize(10)
    .fillColor(COLORS.ink)
    .text(reflText, left + 20, rY + 32, {
      width: contentWidth - 40,
      align: 'center',
      lineGap: 3.4,
    });

  doc.x = left;
  doc.y = rY + rBoxH + 12;
}

export async function generateRevelationsPdf(
  revelations: Revelation[],
  options: { isCompendium: boolean }
): Promise<Buffer> {
  if (revelations.length === 0) {
    throw new Error('At least one revelation is required to build a PDF.');
  }

  const serifRegular = path.join(FONT_DIR, 'DejaVuSerif.ttf');
  const serifBold = path.join(FONT_DIR, 'DejaVuSerif-Bold.ttf');
  const serifItalic = path.join(FONT_DIR, 'DejaVuSerif-Italic.ttf');
  const hebrewRegular = path.join(FONT_DIR, 'DejaVuSans.ttf');
  const hebrewBold = path.join(FONT_DIR, 'DejaVuSans-Bold.ttf');

  for (const fontPath of [serifRegular, serifBold, serifItalic, hebrewRegular, hebrewBold]) {
    if (!fs.existsSync(fontPath)) {
      throw new Error(`Required PDF font missing: ${path.basename(fontPath)}`);
    }
  }

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      bufferPages: true,
      // Explicitly pass DejaVuSerif so PDFKit never tries to load standard-fonts/Helvetica.cjs
      font: serifRegular,
      margins: { top: 56, bottom: 58, left: 54, right: 54 },
      info: {
        Title: options.isCompendium
          ? 'PHANEROSIS — Complete Unveiled Compendium'
          : `PHANEROSIS — ${revelations[0].title}`,
        Author: 'PHANEROSIS (φανέρωσις)',
        Subject: 'Deep Biblical Revelations from Scripture Alone',
      },
    });

    const chunks: Uint8Array[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    // Register full Unicode DejaVu fonts
    doc.registerFont('Serif', serifRegular);
    doc.registerFont('SerifBold', serifBold);
    doc.registerFont('SerifItalic', serifItalic);
    doc.registerFont('Hebrew', hebrewRegular);
    doc.registerFont('HebrewBold', hebrewBold);

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const isMultiCompendium = options.isCompendium && revelations.length > 1;

    if (isMultiCompendium) {
      renderCompendiumCover(doc, revelations, contentWidth);
      revelations.forEach((rev, idx) => {
        doc.addPage();
        renderSingleRevelation(
          doc,
          rev,
          contentWidth,
          `REVELATION ${idx + 1} OF ${revelations.length}`
        );
      });
    } else {
      renderSingleRevelation(doc, revelations[0], contentWidth);
    }

    // Add running footer to all content pages (skip cover page on compendium)
    const range = doc.bufferedPageRange();
    const skipFirst = isMultiCompendium ? 1 : 0;
    for (let i = skipFirst; i < range.count; i++) {
      doc.switchToPage(range.start + i);
      const footerY = doc.page.height - 38;
      doc
        .save()
        .moveTo(doc.page.margins.left, footerY - 6)
        .lineTo(doc.page.width - doc.page.margins.right, footerY - 6)
        .lineWidth(0.5)
        .strokeColor(COLORS.goldLight)
        .stroke()
        .restore();

      doc
        .font('SerifItalic')
        .fontSize(7.8)
        .fillColor(COLORS.muted)
        .text('PHANEROSIS (φανέρωσις)  ·  Scripture Unveiled', doc.page.margins.left, footerY, {
          width: contentWidth / 2,
          align: 'left',
          lineBreak: false,
        });

      const pageNumber = isMultiCompendium ? i : i + 1;
      const totalPages = isMultiCompendium ? range.count - 1 : range.count;
      doc
        .font('Serif')
        .fontSize(7.8)
        .fillColor(COLORS.muted)
        .text(`Page ${pageNumber} of ${totalPages}`, doc.page.margins.left + contentWidth / 2, footerY, {
          width: contentWidth / 2,
          align: 'right',
          lineBreak: false,
        });
    }

    doc.end();
  });
}

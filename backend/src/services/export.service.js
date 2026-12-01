import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';

/**
 * Generate PDF buffer from notes object
 */
export const generatePDF = (notes, lectureTitle) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const buffers = [];

    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // Title
    doc.fontSize(22).font('Helvetica-Bold').text(lectureTitle || notes.title || 'Lecture Notes', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica').fillColor('#666666').text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.fillColor('#000000').moveDown(1);

    // Divider
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#cccccc').moveDown(1);

    // Summary
    if (notes.summary) {
      doc.fontSize(13).font('Helvetica-Bold').text('Summary');
      doc.moveDown(0.3);
      doc.fontSize(11).font('Helvetica').text(notes.summary, { align: 'justify' });
      doc.moveDown(1);
    }

    // Key Points
    if (notes.keyPoints?.length) {
      doc.fontSize(13).font('Helvetica-Bold').text('Key Points');
      doc.moveDown(0.3);
      notes.keyPoints.forEach((point) => {
        doc.fontSize(11).font('Helvetica').text(`• ${point}`, { indent: 15 });
      });
      doc.moveDown(1);
    }

    // Sections
    if (notes.sections?.length) {
      doc.fontSize(13).font('Helvetica-Bold').text('Notes');
      doc.moveDown(0.3);

      notes.sections.forEach((section) => {
        switch (section.type) {
          case 'heading':
            doc.moveDown(0.5).fontSize(13).font('Helvetica-Bold').fillColor('#1a56db').text(section.content);
            doc.fillColor('#000000');
            break;
          case 'subheading':
            doc.moveDown(0.3).fontSize(12).font('Helvetica-Bold').fillColor('#374151').text(section.content, { indent: 10 });
            doc.fillColor('#000000');
            break;
          case 'bullet':
            doc.fontSize(11).font('Helvetica').text(`• ${section.content}`, { indent: 20 });
            break;
          case 'definition':
            doc.moveDown(0.2).fontSize(11).font('Helvetica-Bold').fillColor('#059669').text(`📖 ${section.content}`, { indent: 15 });
            doc.fillColor('#000000');
            break;
          case 'example':
            doc.moveDown(0.2).fontSize(11).font('Helvetica-Oblique').fillColor('#7c3aed').text(`💡 ${section.content}`, { indent: 15 });
            doc.fillColor('#000000');
            break;
          case 'important':
            doc.moveDown(0.2).fontSize(11).font('Helvetica-Bold').fillColor('#dc2626').text(`⚠️ ${section.content}`, { indent: 15 });
            doc.fillColor('#000000');
            break;
          default:
            doc.fontSize(11).font('Helvetica').text(section.content, { indent: 15 });
        }
        doc.moveDown(0.2);
      });
    }

    // Definitions
    if (notes.definitions?.length) {
      doc.moveDown(0.5).moveTo(50, doc.y).lineTo(550, doc.y).stroke('#cccccc').moveDown(0.5);
      doc.fontSize(13).font('Helvetica-Bold').text('Definitions');
      doc.moveDown(0.3);
      notes.definitions.forEach((def) => {
        doc.fontSize(11).font('Helvetica-Bold').text(def.term + ': ', { continued: true });
        doc.font('Helvetica').text(def.definition);
      });
    }

    // Flashcards
    if (notes.flashcards?.length) {
      doc.moveDown(0.5).moveTo(50, doc.y).lineTo(550, doc.y).stroke('#cccccc').moveDown(0.5);
      doc.fontSize(13).font('Helvetica-Bold').text('Flashcards');
      doc.moveDown(0.3);
      notes.flashcards.forEach((card, i) => {
        doc.fontSize(11).font('Helvetica-Bold').text(`Q${i + 1}: ${card.question}`);
        doc.font('Helvetica').fillColor('#059669').text(`A: ${card.answer}`, { indent: 15 });
        doc.fillColor('#000000').moveDown(0.3);
      });
    }

    doc.end();
  });
};

/**
 * Generate DOCX buffer from notes object
 */
export const generateDOCX = async (notes, lectureTitle) => {
  const children = [];

  // Title
  children.push(
    new Paragraph({
      text: lectureTitle || notes.title || 'Lecture Notes',
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    })
  );

  children.push(
    new Paragraph({
      children: [new TextRun({ text: `Generated: ${new Date().toLocaleDateString()}`, color: '888888', size: 20 })],
      alignment: AlignmentType.CENTER,
    })
  );

  // Summary
  if (notes.summary) {
    children.push(new Paragraph({ text: 'Summary', heading: HeadingLevel.HEADING_1 }));
    children.push(new Paragraph({ text: notes.summary }));
  }

  // Key Points
  if (notes.keyPoints?.length) {
    children.push(new Paragraph({ text: 'Key Points', heading: HeadingLevel.HEADING_1 }));
    notes.keyPoints.forEach((point) => {
      children.push(new Paragraph({ text: `• ${point}`, indent: { left: 360 } }));
    });
  }

  // Sections
  if (notes.sections?.length) {
    children.push(new Paragraph({ text: 'Notes', heading: HeadingLevel.HEADING_1 }));
    notes.sections.forEach((section) => {
      switch (section.type) {
        case 'heading':
          children.push(new Paragraph({ text: section.content, heading: HeadingLevel.HEADING_2 }));
          break;
        case 'subheading':
          children.push(new Paragraph({ text: section.content, heading: HeadingLevel.HEADING_3 }));
          break;
        case 'bullet':
          children.push(new Paragraph({ text: `• ${section.content}`, indent: { left: 360 } }));
          break;
        case 'definition':
          children.push(new Paragraph({ children: [new TextRun({ text: `📖 ${section.content}`, color: '059669', bold: true })] }));
          break;
        case 'example':
          children.push(new Paragraph({ children: [new TextRun({ text: `💡 ${section.content}`, color: '7c3aed', italics: true })] }));
          break;
        case 'important':
          children.push(new Paragraph({ children: [new TextRun({ text: `⚠️ ${section.content}`, color: 'dc2626', bold: true })] }));
          break;
        default:
          children.push(new Paragraph({ text: section.content }));
      }
    });
  }

  // Definitions
  if (notes.definitions?.length) {
    children.push(new Paragraph({ text: 'Definitions', heading: HeadingLevel.HEADING_1 }));
    notes.definitions.forEach((def) => {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${def.term}: `, bold: true }),
            new TextRun({ text: def.definition }),
          ],
        })
      );
    });
  }

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
};

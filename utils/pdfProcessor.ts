// This makes TypeScript happy about the globals injected by the CDN scripts
declare const PDFLib: any;
declare const saveAs: any;
declare const JSZip: any;

const { PDFDocument, rgb, StandardFonts, degrees } = PDFLib;

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
}

export const processFiles = async (toolId: string, files: File[], options: Record<string, any>) => {
    switch (toolId) {
        case 'merge-pdf':
            await mergePdfs(files);
            break;
        case 'split-pdf':
            await splitPdf(files[0]);
            break;
        case 'rotate-pdf':
            await rotatePdf(files[0], options.rotationAngle);
            break;
        case 'watermark-pdf':
            await watermarkPdf(files[0], options.watermarkText);
            break;
        case 'jpg-to-pdf':
            await jpgToPdf(files);
            break;
        case 'page-number-pdf':
             await addPageNumbers(files[0], options.pageNumberPosition);
             break;
        default:
            throw new Error("This tool is not yet implemented on the client-side.");
    }
};

async function mergePdfs(files: File[]) {
    if (files.length < 2) throw new Error("Please select at least two PDF files to merge.");
    const mergedPdf = await PDFDocument.create();
    for (const file of files) {
        const arrayBuffer = await readFileAsArrayBuffer(file);
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach(page => mergedPdf.addPage(page));
    }
    const pdfBytes = await mergedPdf.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    saveAs(blob, 'merged.pdf');
}

async function splitPdf(file: File) {
    if (!file) throw new Error("Please select a PDF file to split.");
    const zip = new JSZip();
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdf = await PDFDocument.load(arrayBuffer);
    const pageCount = pdf.getPageCount();

    for (let i = 0; i < pageCount; i++) {
        const newPdf = await PDFDocument.create();
        const [copiedPage] = await newPdf.copyPages(pdf, [i]);
        newPdf.addPage(copiedPage);
        const pdfBytes = await newPdf.save();
        zip.file(`page_${i + 1}.pdf`, pdfBytes);
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    saveAs(zipBlob, 'split_pages.zip');
}

async function rotatePdf(file: File, angle: number) {
    if (!file) throw new Error("Please select a PDF file to rotate.");
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdf = await PDFDocument.load(arrayBuffer);
    const pages = pdf.getPages();
    pages.forEach(page => {
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees(currentRotation + Number(angle)));
    });
    const pdfBytes = await pdf.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    saveAs(blob, 'rotated.pdf');
}

async function watermarkPdf(file: File, text: string) {
    if (!file) throw new Error("Please select a PDF file to watermark.");
    if (!text) throw new Error("Watermark text cannot be empty.");
    
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdf = await PDFDocument.load(arrayBuffer);
    const helveticaFont = await pdf.embedFont(StandardFonts.Helvetica);
    const pages = pdf.getPages();

    for (const page of pages) {
        const { width, height } = page.getSize();
        const fontSize = Math.min(width, height) / 10;
        page.drawText(text, {
            x: width / 2 - (text.length * fontSize) / 4,
            y: height / 2,
            font: helveticaFont,
            size: fontSize,
            color: rgb(0.75, 0.75, 0.75),
            opacity: 0.5,
            rotate: degrees(45),
        });
    }

    const pdfBytes = await pdf.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    saveAs(blob, 'watermarked.pdf');
}

async function jpgToPdf(files: File[]) {
    if (files.length === 0) throw new Error("Please select at least one image file.");
    const pdfDoc = await PDFDocument.create();

    for (const file of files) {
        const arrayBuffer = await readFileAsArrayBuffer(file);
        let image;
        if (file.type === 'image/png') {
            image = await pdfDoc.embedPng(arrayBuffer);
        } else {
            image = await pdfDoc.embedJpg(arrayBuffer);
        }

        const page = pdfDoc.addPage([image.width, image.height]);
        page.drawImage(image, {
            x: 0,
            y: 0,
            width: image.width,
            height: image.height,
        });
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    saveAs(blob, 'converted.pdf');
}

async function addPageNumbers(file: File, position: string) {
    if (!file) throw new Error("Please select a PDF file.");
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdfDoc = await PDFDocument.load(arrayBuffer);
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;

    for (let i = 0; i < totalPages; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();
        const pageNumberText = `${i + 1} / ${totalPages}`;
        const textSize = 12;
        const textWidth = helveticaFont.widthOfTextAtSize(pageNumberText, textSize);

        let x, y;
        const margin = 30;

        const [vertical, horizontal] = position.split('-');

        y = vertical === 'top' ? height - margin : margin;
        if (horizontal === 'left') x = margin;
        else if (horizontal === 'center') x = width / 2 - textWidth / 2;
        else x = width - textWidth - margin;
        
        page.drawText(pageNumberText, {
            x,
            y,
            font: helveticaFont,
            size: textSize,
            color: rgb(0, 0, 0),
        });
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    saveAs(blob, 'paginated.pdf');
}

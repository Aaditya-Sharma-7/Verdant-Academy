/**
 * Verdant Academy - Certificate PDF Generator
 * Pure Node.js Standards-compliant PDF-1.4 Generator
 * Produces a printable, landscape-oriented Certificate of Completion
 */

function escapePdfText(str) {
  if (!str) return "";
  return str
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Generate a binary PDF Buffer for a Certificate of Completion
 */
function generateCertificatePdfBuffer({
  certificateNumber,
  studentName,
  courseTitle,
  instructorName,
  issuedAt,
}) {
  const dateStr = new Date(issuedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const safeCertNum = escapePdfText(certificateNumber);
  const safeStudentName = escapePdfText(studentName);
  const safeCourseTitle = escapePdfText(courseTitle);
  const safeInstructor = escapePdfText(instructorName);
  const safeDate = escapePdfText(dateStr);

  // Landscape letter dimensions: 792 x 612 points
  // Content stream instructions:
  const contentStream = `
q
0.09 0.40 0.27 rg
20 20 752 572 re
2 w
0.09 0.40 0.27 RG
S

0.13 0.55 0.38 RG
1.5 w
28 28 736 556 re
S

BT
/F1 16 Tf
0.09 0.40 0.27 rg
296 525 Td
(VERDANT ACADEMY) Tj
ET

BT
/F1 28 Tf
0.08 0.15 0.12 rg
175 465 Td
(CERTIFICATE OF COMPLETION) Tj
ET

BT
/F2 13 Tf
0.35 0.35 0.35 rg
310 425 Td
(This certifies that) Tj
ET

BT
/F1 24 Tf
0.09 0.40 0.27 rg
240 375 Td
(${safeStudentName}) Tj
ET

BT
/F2 13 Tf
0.35 0.35 0.35 rg
255 335 Td
(has successfully completed the online curriculum for) Tj
ET

BT
/F1 20 Tf
0.12 0.18 0.24 rg
200 290 Td
(${safeCourseTitle}) Tj
ET

0.80 0.85 0.82 RG
1 w
120 210 m
320 210 l
S

472 210 m
672 210 l
S

BT
/F2 11 Tf
0.25 0.25 0.25 rg
145 190 Td
(Instructor: ${safeInstructor}) Tj
ET

BT
/F2 11 Tf
0.25 0.25 0.25 rg
510 190 Td
(Issued on: ${safeDate}) Tj
ET

BT
/F2 10 Tf
0.45 0.45 0.45 rg
265 80 Td
(Verified Credential ID: ${safeCertNum}) Tj
ET

Q
`.trim();

  const streamLength = Buffer.byteLength(contentStream, "utf-8");

  // Construct PDF objects
  const objects = [
    // 1: Catalog
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
    // 2: Pages
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
    // 3: Page (Landscape 792 x 612)
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n`,
    // 4: Content stream
    `4 0 obj\n<< /Length ${streamLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    // 5: Font F1 (Helvetica-Bold)
    `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`,
    // 6: Font F2 (Helvetica)
    `6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`,
  ];

  let offset = 0;
  const header = `%PDF-1.4\n`;
  offset += Buffer.byteLength(header, "utf-8");

  const xrefEntries = [`0000000000 65535 f \n`];

  for (const obj of objects) {
    const formattedOffset = String(offset).padStart(10, "0");
    xrefEntries.push(`${formattedOffset} 00000 n \n`);
    offset += Buffer.byteLength(obj, "utf-8");
  }

  const startxref = offset;
  const xref = `xref\n0 ${objects.length + 1}\n${xrefEntries.join("")}`;
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startxref}\n%%EOF\n`;

  const fullPdf = header + objects.join("") + xref + trailer;
  return Buffer.from(fullPdf, "utf-8");
}

module.exports = {
  generateCertificatePdfBuffer,
};


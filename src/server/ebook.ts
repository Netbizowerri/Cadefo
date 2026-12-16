function escapePdfText(input: string): string {
  return input.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a clean, valid PDF 1.4 E-Book document for CADEFO World Christian Business Club members.
 */
export function generateMemberEbookPdf(memberName: string, membershipNumber: string): Buffer {
  const pagesText: string[][] = [
    [
      'CHRISTIAN AFRICA DEVELOPMENT FOUNDATION (CADEFO)',
      'World Christian Business Club — Official Member E-Book',
      '------------------------------------------------------------------------',
      '',
      'STEWARDSHIP, INTEGRITY & ENTERPRISE',
      'Biblical Principles for Sustainable African Commerce',
      '',
      `Prepared exclusively for: ${memberName}`,
      `Membership Number: ${membershipNumber}`,
      'Edition: 2026 Foundation Release',
      '',
      'CHAPTER 1: COVENANT STEWARDSHIP IN THE MARKETPLACE',
      'Christian enterprise across Africa begins with a clear conviction: every',
      'business is an instrument of service, accountability, and community renewal.',
      'True prosperity is measured not by shortcuts or fleeting gain, but by',
      'trustworthy contracts, fair wages, disciplined financial records, and',
      'products or services that genuinely uplift neighbours and nations.',
      '',
      'Key Commitments of Every World Christian Business Club Member:',
      '1. Honesty in Weight, Measure, and Pricing (Proverbs 11:1)',
      '2. Covenant Care for Employees, Suppliers, and Customers',
      '3. Transparent Accounting and Timely Tax & Civic Obligations',
      '4. Mutual Accountability and Generous Community Mentorship',
    ],
    [
      'CHAPTER 2: BUILDING RESILIENT ENTERPRISE & COMMUNITY WEALTH',
      '------------------------------------------------------------------------',
      '',
      'Practical Pillars for Daily Operations:',
      '- Separate personal household spending from business working capital.',
      '- Maintain written agreements with partners, vendors, and clients.',
      '- Set aside emergency reserves and participate in group protection.',
      '- Mentor at least one emerging entrepreneur each year through CADEFO.',
      '',
      'CHAPTER 3: YOUR WORLD CHRISTIAN BUSINESS CLUB BENEFITS',
      '- Official Membership Identity: Permanent ID for all CADEFO programs.',
      '- Annual Stewardship Account: Track dues, renewals, and ledger receipts.',
      '- 20% Direct Referral Reward: Share your Membership Number when inviting',
      '  trusted Christian professionals. Once confirmed, 20% (N200 on N1,000)',
      '  is credited to your reward ledger and activated on the 1st monthly.',
      '- Members Life Insurance Group: Eligible to enrol and submit claims',
      '  directly through your member portal at /insurance.',
      '',
      'CADEFO Secretariat · Lagos & Abuja, Nigeria',
      'Thank you for advancing faith-led enterprise across Africa.',
    ],
  ];

  const objects: string[] = [];
  const addObject = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const fontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const boldFontId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds: number[] = [];
  // Reserve ID 3 for Pages tree after building pages
  const pagesTreePlaceholderIdx = objects.length;
  objects.push('');

  for (const lines of pagesText) {
    const streamCommands: string[] = ['BT'];
    let y = 740;
    lines.forEach((line, idx) => {
      const isHeading = idx <= 1 || line.startsWith('CHAPTER') || line.startsWith('STEWARDSHIP');
      const fontRef = isHeading ? `/F2` : `/F1`;
      const fontSize = idx === 0 ? 13 : isHeading ? 12 : 10.5;
      streamCommands.push(`${fontRef} ${fontSize} Tf`);
      streamCommands.push(`1 0 0 1 54 ${y} Tm`);
      streamCommands.push(`(${escapePdfText(line)}) Tj`);
      y -= isHeading ? 20 : 16;
    });
    streamCommands.push('ET');
    const streamStr = streamCommands.join('\n');
    const contentId = addObject(
      `<< /Length ${Buffer.byteLength(streamStr, 'utf8')} >>\nstream\n${streamStr}\nendstream`,
    );
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesTreePlaceholderIdx + 1} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R /F2 ${boldFontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  const pagesTreeId = pagesTreePlaceholderIdx + 1;
  objects[pagesTreePlaceholderIdx] = `<< /Type /Pages /Kids [${pageIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageIds.length} >>`;

  const catalogId = addObject(`<< /Type /Catalog /Pages ${pagesTreeId} 0 R >>`);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((obj, index) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

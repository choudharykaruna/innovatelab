const express     = require('express');
const PDFDocument = require('pdfkit');
const jwt         = require('jsonwebtoken');
const prisma      = require('../prisma');

const router = express.Router();

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// GET /api/certificate/:courseId
router.get('/:courseId', auth, async (req, res) => {
  try {
    // Find enrollment
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId:   req.user.id,
          courseId: req.params.courseId,
        }
      }
    });

    if (!enrollment)
      return res.status(404).json({ error: 'Enrollment not found' });

    if (enrollment.status !== 'completed')
  return res.status(400).json({ error: 'Course not completed yet' });

    // Get user and course
    const [user, course] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user.id } }),
      prisma.course.findUnique({ where: { id: req.params.courseId } }),
    ]);

    if (!user || !course)
      return res.status(404).json({ error: 'User or course not found' });

    // Save certificate record
    const existingCert = await prisma.certificate.findFirst({
      where: {
        userId:   req.user.id,
        courseId: req.params.courseId,
      }
    });

    let certRecord;
    if (!existingCert) {
      certRecord = await prisma.certificate.create({
        data: {
          userId:   req.user.id,
          courseId: req.params.courseId,
        }
      });
    } else {
      certRecord = existingCert;
    }

    const certNo  = 'IL-' + new Date().getFullYear() + '-' + certRecord.id.slice(-6).toUpperCase();
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    // ── Build PDF ─────────────────────────────────────
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition',
      `attachment; filename="InnovateLab-Certificate-${user.name.replace(/ /g, '-')}.pdf"`
    );
    doc.pipe(res);

    const W = 841.89;
    const H = 595.28;

    // Background
    doc.rect(0, 0, W, H).fill('#0a0a0f');

    // Accent borders
    doc.rect(0, 0, W, 8).fill('#2196f3');
    doc.rect(0, H - 8, W, 8).fill('#2196f3');
    doc.rect(0, 0, 8, H).fill('#2196f3');
    doc.rect(W - 8, 0, 8, H).fill('#2196f3');

    // Inner border
    doc.rect(24, 24, W - 48, H - 48)
       .lineWidth(1)
       .stroke('#2196f3');

    // Corner decorations
    const corners = [[36,36],[W-36,36],[36,H-36],[W-36,H-36]];
    corners.forEach(([x, y]) => {
      doc.circle(x, y, 6).fill('#f59e0b');
    });

    // Top badge
    doc.circle(W / 2, 72, 32).fill('#2196f3');
    doc.fontSize(28).fillColor('#f59e0b').text('*', W/2 - 8, 56);

    // Brand
    doc.fontSize(13)
       .fillColor('#2196f3')
       .font('Helvetica-Bold')
       .text('INNOVATELAB', 0, 116, { align: 'center', width: W });

    // Certificate title
    doc.fontSize(11)
       .fillColor('#6b6b85')
       .font('Helvetica')
       .text('CERTIFICATE OF COMPLETION', 0, 134, {
         align: 'center', width: W, characterSpacing: 3
       });

    // Divider
    doc.moveTo(W/2 - 120, 154).lineTo(W/2 + 120, 154).lineWidth(1).stroke('#2e2e42');

    // This is to certify
    doc.fontSize(13)
       .fillColor('#9999b0')
       .font('Helvetica')
       .text('This is to certify that', 0, 168, { align: 'center', width: W });

    // Student name
    doc.fontSize(36)
       .fillColor('#ffffff')
       .font('Helvetica-Bold')
       .text(user.name, 0, 190, { align: 'center', width: W });

    // Underline name
    const nameWidth = doc.widthOfString(user.name) * 0.9;
    doc.moveTo(W/2 - nameWidth/2, 232)
       .lineTo(W/2 + nameWidth/2, 232)
       .lineWidth(1.5)
       .stroke('#2196f3');

    // Has successfully completed
    doc.fontSize(13)
       .fillColor('#9999b0')
       .font('Helvetica')
       .text('has successfully completed the course', 0, 242, { align: 'center', width: W });

    // Course name
    doc.fontSize(22)
       .fillColor('#2196f3')
       .font('Helvetica-Bold')
       .text(course.title, 0, 264, { align: 'center', width: W });

    // Course tag & level
    doc.fontSize(11)
       .fillColor('#6b6b85')
       .font('Helvetica')
       .text(`${course.tag}  ·  ${course.level}`, 0, 292, { align: 'center', width: W });

    // Divider
    doc.moveTo(W/2 - 200, 320).lineTo(W/2 + 200, 320).lineWidth(0.5).stroke('#2e2e42');

    // Bottom info
    const col1 = W/2 - 220;
    const col2 = W/2 - 60;
    const col3 = W/2 + 80;

    doc.fontSize(9).fillColor('#6b6b85').font('Helvetica')
       .text('DATE OF COMPLETION', col1, 332, { characterSpacing: 1 });
    doc.fontSize(12).fillColor('#ffffff').font('Helvetica-Bold')
       .text(dateStr, col1, 346);

    doc.fontSize(9).fillColor('#6b6b85').font('Helvetica')
       .text('CERTIFICATE NO', col2, 332, { characterSpacing: 1 });
    doc.fontSize(12).fillColor('#ffffff').font('Helvetica-Bold')
       .text(certNo, col2, 346);

    doc.fontSize(9).fillColor('#6b6b85').font('Helvetica')
       .text('GRADE', col3, 332, { characterSpacing: 1 });
    doc.fontSize(12).fillColor('#f59e0b').font('Helvetica-Bold')
       .text('A+', col3, 346);

    // Signature
    doc.moveTo(W/2 - 80, 388).lineTo(W/2 + 80, 388).lineWidth(1).stroke('#2e2e42');
    doc.fontSize(10).fillColor('#ffffff').font('Helvetica-Bold')
       .text('InnovateLab', W/2 - 80, 393, { width: 160, align: 'center' });
    doc.fontSize(8).fillColor('#6b6b85').font('Helvetica')
       .text('Authorized Signature', W/2 - 80, 406, { width: 160, align: 'center' });

    // Verify URL
    doc.fontSize(8).fillColor('#3d3d55').font('Helvetica')
       .text(`Verify at: learn.kulfiwala.in/verify/${certNo}`, 0, H - 40, {
         align: 'center', width: W
       });

    doc.end();

  } catch (err) {
    console.error('Certificate error:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
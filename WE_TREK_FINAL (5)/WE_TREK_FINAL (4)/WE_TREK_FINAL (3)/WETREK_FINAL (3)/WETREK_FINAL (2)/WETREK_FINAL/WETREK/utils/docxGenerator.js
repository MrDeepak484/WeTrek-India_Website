const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableCell, TableRow, WidthType } = require('docx');

async function generateDOCXReport(booking) {
  if (!booking || !booking.User || !booking.Package) {
    throw new Error('Invalid booking data: User or Package is missing');
  }

  const user = booking.User;
  const pkg = booking.Package;

  // Calculate total bookings and revenue for the package
  const db = require('../models');
  const totalBookings = pkg.id ? await db.Booking.count({ where: { packageId: pkg.id } }) : 0;
  const confirmedBookings = pkg.id ? await db.Booking.findAll({
    where: { packageId: pkg.id, status: 'Confirmed' },
    include: [{ model: db.Package }]
  }) : [];
  const totalRevenue = confirmedBookings.reduce((sum, b) => {
    const price = b.Package && b.Package.price ? parseFloat(b.Package.price) : 0;
    return sum + (isNaN(price) ? 0 : price);
  }, 0);

  const bookingRows = [
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Booking ID / Reference Number: ')] }),
        new TableCell({ children: [new Paragraph(booking.id ? booking.id : 'N/A')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Package Name: ')] }),
        new TableCell({ children: [new Paragraph(pkg.title || 'N/A')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Package Category: ')] }),
        new TableCell({ children: [new Paragraph(pkg.category || 'N/A')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Package Price: ')] }),
        new TableCell({ children: [new Paragraph(`₹${pkg.price && !isNaN(pkg.price) ? pkg.price.toLocaleString() : 'N/A'}`)] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Number of Persons / Seats Booked: ')] }),
        new TableCell({ children: [new Paragraph((booking.number_of_persons || 1).toString())] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Booking Date & Time: ')] }),
        new TableCell({ children: [new Paragraph(booking.booking_date || 'N/A')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Reporting Date (Trip Start Date): ')] }),
        new TableCell({ children: [new Paragraph(booking.booking_date || 'N/A')] }),
      ],
    }),
    new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Duration / Nights')] }),
        new TableCell({ children: [new Paragraph(`${pkg.duration || 'N/A'} / ${pkg.nights || 'N/A'}`)] }),
      ],
    }),
  ];

  if (pkg.category === 'Trekking') {
    bookingRows.push(new TableRow({
      children: [
        new TableCell({ children: [new Paragraph('Difficulty Level')] }),
        new TableCell({ children: [new Paragraph(pkg.difficulty || 'N/A')] }),
      ],
    }));
  }

  bookingRows.push(new TableRow({
    children: [
      new TableCell({ children: [new Paragraph('Booking Status')] }),
      new TableCell({ children: [new Paragraph(booking.status || 'N/A')] }),
    ],
  }));

  const doc = new Document({
    sections: [{
      properties: {},
      children: [
        new Paragraph({
          text: `${user.name || 'N/A'} Report`,
          heading: HeadingLevel.TITLE,
        }),
        new Paragraph({
          text: 'USER / CUSTOMER DETAILS',
          heading: HeadingLevel.HEADING_1,
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Full Name: ')] }),
                new TableCell({ children: [new Paragraph(user.name || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Email: ')] }),
                new TableCell({ children: [new Paragraph(user.email || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Phone Number: ')] }),
                new TableCell({ children: [new Paragraph(user.phone || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Age: ')] }),
                new TableCell({ children: [new Paragraph('N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Gender: ')] }),
                new TableCell({ children: [new Paragraph('N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Address: ')] }),
                new TableCell({ children: [new Paragraph('N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('User ID: ')] }),
                new TableCell({ children: [new Paragraph(user.id ? user.id.toString() : 'N/A')] }),
              ],
            }),
          ],
        }),
        new Paragraph({
          text: 'BOOKING DETAILS',
          heading: HeadingLevel.HEADING_1,
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: bookingRows,
        }),
        new Paragraph({
          text: 'PAYMENT DETAILS',
          heading: HeadingLevel.HEADING_1,
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Payment ID / Transaction Number: ')] }),
                new TableCell({ children: [new Paragraph(booking.payment_id || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Payment Status: ')] }),
                new TableCell({ children: [new Paragraph(booking.payment_status || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Payment Method: ')] }),
                new TableCell({ children: [new Paragraph(booking.payment_method || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Amount Paid: ')] }),
                new TableCell({ children: [new Paragraph(`₹${booking.amount_paid ? booking.amount_paid.toLocaleString() : 'N/A'}`)] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Taxes / Discounts: ')] }),
                new TableCell({ children: [new Paragraph(`₹${booking.taxes || 0} / ₹${booking.discounts || 0}`)] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Date of Payment: ')] }),
                new TableCell({ children: [new Paragraph(booking.createdAt ? booking.createdAt.toString() : 'N/A')] }),
              ],
            }),
          ],
        }),
        new Paragraph({
          text: 'TRAVEL / PACKAGE SPECIFIC DETAILS',
          heading: HeadingLevel.HEADING_1,
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Package Location: ')] }),
                new TableCell({ children: [new Paragraph(pkg.location || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Inclusions: ')] }),
                new TableCell({ children: [new Paragraph(pkg.inclusions ? JSON.stringify(pkg.inclusions) : 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Special Requests: ')] }),
                new TableCell({ children: [new Paragraph(booking.special_requests || 'N/A')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Booking Notes / Remarks: ')] }),
                new TableCell({ children: [new Paragraph(booking.booking_notes || 'N/A')] }),
              ],
            }),
          ],
        }),
        new Paragraph({
          text: 'REPORT METADATA',
          heading: HeadingLevel.HEADING_1,
        }),
        new Table({
          width: {
            size: 100,
            type: WidthType.PERCENTAGE,
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Report Generated On: ')] }),
                new TableCell({ children: [new Paragraph(new Date().toISOString())] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Generated By: ')] }),
                new TableCell({ children: [new Paragraph('Admin')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Total Number of Bookings: ')] }),
                new TableCell({ children: [new Paragraph(totalBookings ? totalBookings.toString() : '0')] }),
              ],
            }),
            new TableRow({
              children: [
                new TableCell({ children: [new Paragraph('Total Revenue Collected: ')] }),
                new TableCell({ children: [new Paragraph(`₹${totalRevenue ? totalRevenue.toLocaleString() : '0'}`)] }),
              ],
            }),
          ],
        }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  return buffer;
}

module.exports = { generateDOCXReport };

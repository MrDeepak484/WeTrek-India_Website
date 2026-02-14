# TODO: Implement Professional User-Wise Booking Report System

## 1. Update Booking Model
- Add payment-related fields: payment_id, payment_status, payment_method, amount_paid, taxes, discounts, payment_date
- Add booking details: special_requests, booking_notes, number_of_persons

## 2. Update Routes in admin.js
- Change /reports/:category/:packageId/bookings to /reports/:category/:packageId
- Update view/download routes to /reports/:category/:packageId/:bookingId/view and /reports/:category/:packageId/:bookingId/download

## 3. Update EJS Templates
- trekking-report.ejs: Change button link to /admin/reports/trekking/<%= pkg.id %>
- biking-report.ejs: Change button link to /admin/reports/biking/<%= pkg.id %>
- tourism-report.ejs: Change button link to /admin/reports/tourism/<%= pkg.id %>
- package-bookings.ejs: Rename to package-reports.ejs and update to show user-wise reports with eye/download icons

## 4. Enhance docxGenerator.js
- Use tables for formatting
- Include all sections: User Details, Booking Details, Payment Details, Package Details, Report Metadata
- Fetch data from updated Booking model

## 5. Update admin.css
- Add styles for report cards, buttons, and icons to match admin theme

## 6. Test and Verify
- Ensure reports auto-appear on booking and auto-remove on package delete
- Test DOCX generation and download
- Verify UI consistency

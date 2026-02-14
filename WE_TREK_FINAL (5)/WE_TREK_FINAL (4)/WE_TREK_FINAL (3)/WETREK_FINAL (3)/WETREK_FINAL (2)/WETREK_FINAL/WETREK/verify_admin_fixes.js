const axios = require('axios');
const fs = require('fs');

async function verifyFixes() {
    try {
        // 1. Verify Dashboard EJS Syntax
        const dashboardContent = fs.readFileSync('views/admin/dashboard.ejs', 'utf8');
        if (dashboardContent.includes('<%- JSON.stringify(bookings) %>')) {
            console.log('✅ Dashboard EJS syntax fixed.');
        } else {
            console.error('❌ Dashboard EJS syntax still incorrect.');
        }

        // 2. Verify Logout Redirect
        // We can't easily check the redirect target without a session, but we can check the code file.
        const adminRouteContent = fs.readFileSync('routes/admin.js', 'utf8');
        if (adminRouteContent.includes("res.redirect('/admin/login');")) {
            console.log('✅ Logout redirect updated to /admin/login.');
        } else {
            console.error('❌ Logout redirect incorrect.');
        }

        // 3. Check Server Status
        const response = await axios.get('http://localhost:3001/');
        if (response.status === 200) {
            console.log('✅ Server is running.');
        }

    } catch (error) {
        console.error('Verification failed:', error.message);
    }
}

verifyFixes();

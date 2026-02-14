const axios = require('axios');

async function verifyFixes() {
    try {
        // 1. Check Cache-Control Header
        const response = await axios.get('http://localhost:3001/');
        const cacheControl = response.headers['cache-control'];
        console.log('Cache-Control Header:', cacheControl);

        if (cacheControl && cacheControl.includes('no-store')) {
            console.log('✅ Cache-Control header is correct.');
        } else {
            console.error('❌ Cache-Control header is missing or incorrect.');
        }

        // 2. Check for auth-required-form class
        if (response.data.includes('class="auth-required-form"')) {
            console.log('✅ Booking forms have auth-required-form class.');
        } else {
            console.error('❌ Booking forms missing auth-required-form class.');
        }

    } catch (error) {
        console.error('Verification failed:', error.message);
    }
}

verifyFixes();

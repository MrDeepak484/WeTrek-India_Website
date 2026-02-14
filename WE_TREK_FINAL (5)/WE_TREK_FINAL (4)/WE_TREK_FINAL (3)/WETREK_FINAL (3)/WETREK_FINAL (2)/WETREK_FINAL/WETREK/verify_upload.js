const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

async function verifyUpload() {
    try {
        // 1. Login as Admin
        const loginResponse = await axios.post('http://localhost:3001/admin/login', {
            username: 'Veera',
            password: 'Veera@2025'
        }, {
            maxRedirects: 0,
            validateStatus: status => status >= 200 && status < 400
        });

        const cookie = loginResponse.headers['set-cookie'];
        console.log('Logged in, cookie:', cookie);

        // 2. Create a dummy image file
        const dummyImagePath = path.join(__dirname, 'test_image.txt');
        fs.writeFileSync(dummyImagePath, 'This is a test image content');

        // 3. Prepare Form Data
        const form = new FormData();
        form.append('title', 'Test Package');
        form.append('category', 'Trekking');
        form.append('price', '1000');
        form.append('duration', '2 Days');
        form.append('difficulty', 'Easy');
        form.append('location', 'Test Location');
        form.append('description', 'Test Description');
        form.append('image', fs.createReadStream(dummyImagePath));

        // 4. Send POST request
        const uploadResponse = await axios.post('http://localhost:3001/admin/add-package', form, {
            headers: {
                ...form.getHeaders(),
                Cookie: cookie
            },
            maxRedirects: 0,
            validateStatus: status => status >= 200 && status < 400
        });

        console.log('Upload response status:', uploadResponse.status);
        if (uploadResponse.status === 302) {
            console.log('Upload successful (redirected)');
        } else {
            console.error('Upload failed');
        }

        // Cleanup
        fs.unlinkSync(dummyImagePath);

    } catch (error) {
        console.error('Verification failed:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
        }
    }
}

verifyUpload();

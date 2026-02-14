const db = require('./models');

async function testBooking() {
    try {
        await db.sequelize.authenticate();
        console.log('Database connected.');

        // 1. Get a User
        let user = await db.User.findOne();
        if (!user) {
            console.log('No user found, creating one...');
            user = await db.User.create({
                name: 'Test User',
                email: 'test@example.com',
                username: 'testuser',
                password: 'password',
                membership_tier: 'Silver'
            });
        }
        console.log('User ID:', user.id);

        // 2. Get a Package
        let pkg = await db.Package.findOne();
        if (!pkg) {
            console.log('No package found, creating one...');
            pkg = await db.Package.create({
                title: 'Test Trek',
                category: 'Trekking',
                price: 1000,
                duration: '2 Days',
                difficulty: 'Easy',
                location: 'Test Loc'
            });
        }
        console.log('Package ID:', pkg.id);

        // 3. Create Booking
        console.log('Attempting to create booking...');
        const booking = await db.Booking.create({
            userId: user.id,
            packageId: pkg.id,
            status: 'Confirmed',
            booking_date: new Date(),
            package_title: pkg.title,
            package_price: pkg.price
        });

        console.log('Booking created with ID:', booking.id);
        console.log('Booking Values:', JSON.stringify(booking.toJSON(), null, 2));

        // 4. Verify from DB
        const savedBooking = await db.Booking.findByPk(booking.id);
        console.log('Saved Booking from DB:', JSON.stringify(savedBooking.toJSON(), null, 2));

        const fs = require('fs');
        let output = '';
        if (savedBooking.userId && savedBooking.packageId) {
            output = 'SUCCESS: userId and packageId are saved.\n';
        } else {
            output = 'FAILURE: userId or packageId is NULL.\n';
        }
        output += JSON.stringify(savedBooking.toJSON(), null, 2);
        fs.writeFileSync('test_output.txt', output);
        console.log('Output written to test_output.txt');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

testBooking();

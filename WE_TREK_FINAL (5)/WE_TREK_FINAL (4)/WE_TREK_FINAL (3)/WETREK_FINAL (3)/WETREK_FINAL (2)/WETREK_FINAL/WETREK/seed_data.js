const db = require('./models');
const bcrypt = require('bcryptjs');

async function seed() {
    try {
        // Check if data exists
        const packageCount = await db.Package.count();
        if (packageCount > 0) {
            console.log('Database already has data. Skipping seed.');
            return;
        }

        console.log('Seeding database...');

        // Create Users
        const hashedPassword = await bcrypt.hash('password123', 10);
        const users = await db.User.bulkCreate([
            { name: 'John Doe', email: 'john@example.com', password: hashedPassword, phone: '1234567890', membership_tier: 'Silver' },
            { name: 'Jane Smith', email: 'jane@example.com', password: hashedPassword, phone: '0987654321', membership_tier: 'Gold', membership_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
            { name: 'Alice Johnson', email: 'alice@example.com', password: hashedPassword, phone: '1122334455', membership_tier: 'Elite', membership_expiry: new Date(Date.now() + 730 * 24 * 60 * 60 * 1000) }
        ]);

        // Create Packages
        const packages = await db.Package.bulkCreate([
            { title: 'Himalayan Trek', category: 'Trekking', price: 15000, duration: '7 Days', difficulty: 'Hard', location: 'Himalayas', description: 'A challenging trek.', image_url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' },
            { title: 'Forest Bike Ride', category: 'Biking', price: 5000, duration: '1 Day', difficulty: 'Moderate', location: 'Forest Trail', description: 'Exciting bike ride.', image_url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' },
            { title: 'City Tour', category: 'Tourism', price: 3000, duration: '1 Day', difficulty: 'Easy', location: 'City Center', description: 'Relaxing tour.', image_url: 'https://images.unsplash.com/photo-1548013146-72479768bada?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80' }
        ]);

        // Create Bookings
        await db.Booking.bulkCreate([
            { user_id: users[0].id, package_id: packages[0].id, status: 'Pending' },
            { user_id: users[1].id, package_id: packages[1].id, status: 'Confirmed' },
            { user_id: users[2].id, package_id: packages[2].id, status: 'Confirmed' }
        ]);

        console.log('✅ Database seeded successfully.');
    } catch (error) {
        console.error('Seeding failed:', error);
    }
}

seed();

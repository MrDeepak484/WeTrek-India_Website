const db = require('./models');

const seed = async () => {
    try {
        await db.sequelize.sync({ force: true }); // Reset DB

        // Create Packages
        const packages = [
            {
                title: 'Valley of Flowers',
                category: 'Trekking',
                price: 15000,
                duration: '6 Days',
                difficulty: 'Moderate',
                location: 'Uttarakhand',
                image_url: 'https://images.unsplash.com/photo-1587595431973-160d0d94add1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                description: 'Experience the breathtaking beauty of the Valley of Flowers, a UNESCO World Heritage Site known for its meadows of endemic alpine flowers and the variety of flora.'
            },
            {
                title: 'Kedarkantha Trek',
                category: 'Trekking',
                price: 12000,
                duration: '5 Days',
                difficulty: 'Easy-Moderate',
                location: 'Uttarakhand',
                image_url: 'https://images.unsplash.com/photo-1605640840605-14ac1855827b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                description: 'A classic winter trek that offers a 360-degree view of famous mountain summits. Perfect for beginners and nature lovers.'
            },
            {
                title: 'Manali to Leh Biking',
                category: 'Biking',
                price: 35000,
                duration: '10 Days',
                difficulty: 'Hard',
                location: 'Himachal & Ladakh',
                image_url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                description: 'The ultimate biking adventure crossing high altitude passes, rugged terrains, and the mesmerizing landscapes of Ladakh.'
            },
            {
                title: 'Rishikesh Rafting & Camping',
                category: 'Tourism',
                price: 5000,
                duration: '2 Days',
                difficulty: 'Easy',
                location: 'Rishikesh',
                image_url: 'https://images.unsplash.com/photo-1548013146-72479768bada?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
                description: 'Enjoy the thrill of white water rafting on the Ganges and a peaceful camping experience by the riverside.'
            }
        ];

        await db.Package.bulkCreate(packages);

        console.log('Database seeded!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding failed:', error);
        process.exit(1);
    }
};

seed();

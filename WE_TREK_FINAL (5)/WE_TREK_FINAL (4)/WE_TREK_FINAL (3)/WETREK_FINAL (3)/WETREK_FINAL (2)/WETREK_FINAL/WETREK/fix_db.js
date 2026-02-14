const { sequelize } = require('./models');

const fixDatabase = async () => {
    try {
        // Alter the description column to TEXT instead of VARCHAR
        await sequelize.query('ALTER TABLE "Packages" ALTER COLUMN "description" TYPE TEXT;');
        console.log('Description column changed to TEXT successfully.');

        // Also fix image_url in case it's also VARCHAR(255)
        await sequelize.query('ALTER TABLE "Packages" ALTER COLUMN "image_url" TYPE TEXT;');
        console.log('Image_url column changed to TEXT successfully.');

        console.log('Database schema fixed!');
        process.exit(0);
    } catch (error) {
        console.error('Error fixing database:', error.message);
        console.log('\nNote: If tables don\'t exist, that\'s okay - they will be created correctly on next server start.');
        process.exit(0);
    }
};

fixDatabase();

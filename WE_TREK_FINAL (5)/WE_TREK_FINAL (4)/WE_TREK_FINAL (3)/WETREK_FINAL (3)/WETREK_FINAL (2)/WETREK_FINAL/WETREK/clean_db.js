const { sequelize } = require('./models');

const cleanDatabase = async () => {
    try {
        // Drop all tables and enums
        await sequelize.drop();
        console.log('All tables dropped.');

        // Now sync with force to recreate everything
        await sequelize.sync({ force: true });
        console.log('Database synced successfully with correct schema.');

        process.exit(0);
    } catch (error) {
        console.error('Error cleaning database:', error);
        process.exit(1);
    }
};

cleanDatabase();

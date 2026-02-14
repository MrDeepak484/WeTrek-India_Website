const db = require('./models');
const fs = require('fs');

async function debug() {
    try {
        await db.sequelize.authenticate();
        console.log('Connection has been established successfully.');

        const tableInfo = await db.sequelize.getQueryInterface().describeTable('Bookings');

        const bookings = await db.Booking.findAll({
            limit: 1,
            order: [['createdAt', 'DESC']],
            include: [db.User, db.Package]
        });

        const output = {
            tableSchema: tableInfo,
            latestBooking: bookings.length > 0 ? bookings[0] : null
        };

        fs.writeFileSync('db_debug.json', JSON.stringify(output, null, 2));
        console.log('Debug info written to db_debug.json');

    } catch (error) {
        console.error('Unable to connect to the database:', error);
    } finally {
        await db.sequelize.close();
    }
}

debug();

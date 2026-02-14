const db = require('./models');

async function debugPackage() {
    try {
        const pkg = await db.Package.findOne();
        if (pkg) {
            console.log('Package Keys:', Object.keys(pkg.toJSON()));
            console.log('Package Data:', JSON.stringify(pkg.toJSON(), null, 2));
        } else {
            console.log('No packages found.');
        }
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await db.sequelize.close();
    }
}

debugPackage();

const Sequelize = require('sequelize');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.sqlite',
  logging: false
});

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.User = require('./User')(sequelize, Sequelize);
db.Package = require('./Package')(sequelize, Sequelize);
db.Booking = require('./Booking')(sequelize, Sequelize);

// Associations
db.User.hasMany(db.Booking, { foreignKey: 'userId' });
db.Booking.belongsTo(db.User, { foreignKey: 'userId' });

db.Package.hasMany(db.Booking, { foreignKey: 'packageId' });
db.Booking.belongsTo(db.Package, { foreignKey: 'packageId' });

module.exports = db;

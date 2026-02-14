module.exports = (sequelize, DataTypes) => {
    const Booking = sequelize.define('Booking', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        status: {
            type: DataTypes.ENUM('Pending', 'Confirmed', 'Cancelled'),
            defaultValue: 'Pending'
        },
        booking_date: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        package_title: {
            type: DataTypes.STRING,
            allowNull: true
        },
        package_price: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        userId: {
            type: DataTypes.UUID,
            allowNull: true
        },
        packageId: {
            type: DataTypes.INTEGER,
            allowNull: true
        }
    });
    return Booking;
};

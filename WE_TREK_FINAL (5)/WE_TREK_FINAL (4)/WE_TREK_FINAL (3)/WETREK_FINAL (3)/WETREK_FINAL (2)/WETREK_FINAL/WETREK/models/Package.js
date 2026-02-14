module.exports = (sequelize, DataTypes) => {
    const Package = sequelize.define('Package', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        title: {
            type: DataTypes.STRING,
            allowNull: false
        },
        category: {
            type: DataTypes.ENUM('Trekking', 'Biking', 'Tourism'),
            allowNull: false
        },
        price: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        duration: {
            type: DataTypes.STRING
        },
        difficulty: {
            type: DataTypes.STRING
        },
        location: {
            type: DataTypes.STRING
        },
        image_url: {
            type: DataTypes.TEXT
        },
        description: {
            type: DataTypes.TEXT
        },
        suitable_for: {
            type: DataTypes.STRING
        },
        start_date: {
            type: DataTypes.DATEONLY
        },
        end_date: {
            type: DataTypes.DATEONLY
        },
        nights: {
            type: DataTypes.INTEGER
        },
        inclusions: {
            type: DataTypes.JSON
        },
        itinerary: {
            type: DataTypes.JSON
        },
        who_can_join: {
            type: DataTypes.JSON
        },
        reporting_dates: {
            type: DataTypes.JSON
        }
    });
    return Package;
};

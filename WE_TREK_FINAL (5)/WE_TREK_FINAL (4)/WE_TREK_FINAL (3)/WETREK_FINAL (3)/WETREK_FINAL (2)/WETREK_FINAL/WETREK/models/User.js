module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define('User', {
        id: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING,
            allowNull: false
        },
        email: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        username: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        password: {
            type: DataTypes.STRING,
            allowNull: false
        },
        phone: {
            type: DataTypes.STRING
        },
        membership_tier: {
            type: DataTypes.ENUM('Silver', 'Gold', 'Elite'),
            defaultValue: 'Silver'
        },
        otp: {
            type: DataTypes.STRING,
            allowNull: true
        },
        otp_expires: {
            type: DataTypes.DATE,
            allowNull: true
        },
        membership_expiry: {
            type: DataTypes.DATE,
            allowNull: true
        },
        profile_picture: {
            type: DataTypes.STRING,
            allowNull: true
        },
        membership_registered_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    });
    return User;
};

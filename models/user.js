module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("User", {
        id_user: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        nama: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        password_hash: {
            type: DataTypes.STRING,
            allowNull: false
        },
        role: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: "owner"
        }
    }, {
        tableName: "users",
        timestamps: true
    });

    User.associate = (models) => {
        User.hasMany(models.Barber, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        User.hasMany(models.Inventory, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        User.hasMany(models.Income, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
        User.hasMany(models.Expense, { foreignKey: "id_user", onDelete: "RESTRICT", onUpdate: "CASCADE" });
    };

    return User;
};

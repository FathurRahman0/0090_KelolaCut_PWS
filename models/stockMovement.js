module.exports = (sequelize, DataTypes) => {
    const StockMovement = sequelize.define("StockMovement", {
        id_movement: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        id_item: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        id_expense: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        jenis_pergerakan: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        jumlah: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        tanggal: {
            type: DataTypes.DATEONLY,
            allowNull: false
        },
        catatan: {
            type: DataTypes.TEXT
        }
    }, {
        tableName: "stock_movements",
        timestamps: false
    });

    StockMovement.associate = (models) => {
        StockMovement.belongsTo(models.Inventory, { foreignKey: "id_item", as: "inventory" });
        StockMovement.belongsTo(models.Expense, { foreignKey: "id_expense", as: "expense" });
    };

    return StockMovement;
};

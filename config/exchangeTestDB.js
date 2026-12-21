const mongoose = require("mongoose");

async function connectExchangeTestDB(integrationMode = false) {

    // 根據執行模式選擇測試資料庫
    const uri = integrationMode
        ? process.env.MONGO_URI
        : process.env.EXCHANGE_TEST_MONGO_URI;

    // 設定預期連線的資料庫名稱
    const expectedDatabase = integrationMode
        ? "diaryExchangeIntegrationTest"
        : "diaryExchangeCoreTest";

    if (!uri || process.env.NODE_ENV !== "development") {
        throw new Error("Invalid test environment");
    }

    const parsed = new URL(uri);

    if (
        parsed.protocol !== "mongodb+srv:" ||
        !parsed.hostname.endsWith(".mongodb.net") ||
        parsed.pathname !== `/${expectedDatabase}`
    ) {
        throw new Error("Invalid exchange test database");
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    if (mongoose.connection.name !== expectedDatabase) {
        throw new Error("Unexpected database name");
    }

    console.log("Database:", mongoose.connection.name);

}

module.exports = connectExchangeTestDB;
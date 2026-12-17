const mongoose = require("mongoose");

async function connectExchangeTestDB() {

    const uri = process.env.EXCHANGE_TEST_MONGO_URI;

    if (!uri || process.env.NODE_ENV !== "development") {
        throw new Error("Invalid test environment");
    }

    const parsed = new URL(uri);

    if (
        parsed.protocol !== "mongodb+srv:" ||
        !parsed.hostname.endsWith(".mongodb.net") ||
        parsed.pathname !== "/diaryExchangeCoreTest"
    ) {
        throw new Error("Invalid exchange test database");
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    if (mongoose.connection.name !== "diaryExchangeCoreTest") {
        throw new Error("Unexpected database name");
    }

    console.log("Database:", mongoose.connection.name);

}

module.exports = connectExchangeTestDB;
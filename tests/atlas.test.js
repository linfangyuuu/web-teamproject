require("dotenv").config();

const mongoose = require("mongoose");

const assert = require("node:assert/strict");

async function main() {

    try {

        const uri = process.env.EXCHANGE_TEST_MONGO_URI;

        if (!uri) {

            throw new Error("Missing exchange test URI");

        }

        await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("Atlas connected successfully");

        assert.equal(
            mongoose.connection.name,
            "diaryExchangeCoreTest"
        );

        console.log("Database:", mongoose.connection.name);

        const result = await mongoose.connection.db.command({
            ping: 1
        });

        assert.equal(result.ok, 1);

        console.log("Ping result:", result);

        console.log("All Atlas connection tests passed");

    } catch (error) {

        console.error("Test failed:", error.name);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log("Database disconnected");

    }

}

main();
const mongoose = require("mongoose");

// 取得 GridFS 儲存空間
function getBucket() {
    return new mongoose.mongo.GridFSBucket(
        mongoose.connection.db,
        { bucketName: "attachments" }
    );
}

// 上傳附件
function uploadFile(buffer, filename, contentType, userId) {
    return new Promise((resolve, reject) => {
        const bucket = getBucket();

        const stream = bucket.openUploadStream(filename, {
            metadata: {
                contentType,
                userId: String(userId)
            }
        });

        stream.on("error", reject);

        stream.on("finish", () => {
            resolve(stream.id.toString());
        });

        stream.end(buffer);
    });
}

// 刪除附件
async function deleteFile(fileId) {
    const bucket = getBucket();

    await bucket.delete(
        new mongoose.Types.ObjectId(fileId)
    );
}

module.exports = {
    getBucket,
    uploadFile,
    deleteFile
};
const MAX_PHOTOS = 5;
const MAX_PHOTO_SIZE = 2 * 1024 * 1024;
const MAX_DRAWING_SIZE = 5 * 1024 * 1024;

function parseAttachment(data, type) {
    if (typeof data !== "string") {
        throw new Error("Invalid attachment");
    }

    const match = data.match(
        /^data:(image\/jpeg|image\/png|application\/pdf);base64,([A-Za-z0-9+/]+={0,2})$/
    );

    if (!match) {
        throw new Error("Invalid file format");
    }

    const contentType = match[1];
    const buffer = Buffer.from(match[2], "base64");

    if (buffer.toString("base64") !== match[2]) {
        throw new Error("Invalid Base64");
    }

    if (type === "photo" && contentType === "application/pdf") {
        throw new Error("Invalid photo format");
    }

    const maxSize = type === "photo"
        ? MAX_PHOTO_SIZE
        : MAX_DRAWING_SIZE;

    if (buffer.length === 0 || buffer.length > maxSize) {
        throw new Error("Invalid file size");
    }

    const validSignature =
        (contentType === "image/jpeg" &&
            buffer.subarray(0, 3).toString("hex") === "ffd8ff") ||
        (contentType === "image/png" &&
            buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") ||
        (contentType === "application/pdf" &&
            buffer.subarray(0, 5).toString() === "%PDF-");

    if (!validSignature) {
        throw new Error("Invalid file content");
    }
    if (type === "drawing" && contentType !== "application/pdf") {
        throw new Error("Drawing must be a PDF file");
    }
    return { buffer, contentType };
}

module.exports = {
    MAX_PHOTOS,
    parseAttachment
};
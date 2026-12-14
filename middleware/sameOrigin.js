function sameOrigin(req, res, next) {

    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const origin = req.get("Origin");

    if (origin !== process.env.APP_ORIGIN) {
        return res.status(403).json({
            success: false,
            message: "Invalid request origin"
        });
    }

    next();

}

module.exports = sameOrigin;
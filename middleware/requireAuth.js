const User = require("../models/User");

async function requireAuth(req, res, next) {

    try {

        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        const user = await User.findById(req.session.userId)
            .select("username nickname country language");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required"
            });
        }

        req.user = user;

        next();

    } catch (error) {

        console.error("Authentication failed:", error.name);

        return res.status(500).json({
            success: false,
            message: "Server error"
        });

    }

}

module.exports = requireAuth;
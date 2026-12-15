const jwt = require("jsonwebtoken");
const User = require("../models/User");

function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.split(" ")[1];
    }
    return req.cookies?.jwt || null;
}

const protect = async (req, res, next) => {
    const token = extractToken(req);

    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
            req.user = await User.findById(decoded.id).select("-password");

            if (req.user && req.user.isBanned) {
                return res.status(403).json({ message: "Your account has been banned by an administrator." });
            }

            next();
        } catch (error) {
            console.error(error);
            res.status(401).json({ message: "Not authorized, token failed" });
        }
    } else {
        res.status(401).json({ message: "Not authorized, no token" });
    }
};

const optionalProtect = async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        req.user = null;
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        const user = await User.findById(decoded.id).select("-password");
        if (user && user.isBanned) {
            return res.status(403).json({ message: "Your account has been banned by an administrator." });
        }
        req.user = user || null;
    } catch {
        req.user = null;
    }
    next();
};

const admin = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        res.status(403).json({ message: "Not authorized as an admin" });
    }
};

module.exports = { protect, optionalProtect, admin };


const express = require("express");
const router = express.Router();
const { Login, AuthUserRole,profile } = require("../controller/auth");
const { authMiddleware } = require("../middleware/auth");

router.post("/login", Login);
router.put("/role", authMiddleware, AuthUserRole);
router.get("/profile", authMiddleware, profile);

module.exports = router;

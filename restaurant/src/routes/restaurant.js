const express = require("express");
const { authMiddleware, isSeller } = require("../middleware/auth");
const uploadFile = require("../middleware/multer");
const { addRestaurant, fetchMyRestaurant } = require("../controller/restaurant");

const router = express.Router();

router.post("/add", authMiddleware, isSeller, uploadFile, addRestaurant);

router.get("/my", authMiddleware, isSeller, fetchMyRestaurant);

module.exports = router;

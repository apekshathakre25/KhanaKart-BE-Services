const express = require("express");
const { authMiddleware, isSeller } = require("../middleware/auth");
const uploadFile = require("../middleware/multer");
const { addRestaurant, fetchMyRestaurant, updateRestaurantStatus, updateRestaurant, getNearByRestaurant, fetchSingleRestaurant } = require("../controller/restaurant");

const router = express.Router();

router.post("/add", authMiddleware, isSeller, uploadFile, addRestaurant);
router.get("/my", authMiddleware, isSeller, fetchMyRestaurant);
router.put("/status", authMiddleware, isSeller, updateRestaurantStatus)
router.put("/edit", authMiddleware, isSeller, updateRestaurant)
router.get("/all", authMiddleware, getNearByRestaurant)
router.get("/:restaurantId", authMiddleware, fetchSingleRestaurant)


module.exports = router;

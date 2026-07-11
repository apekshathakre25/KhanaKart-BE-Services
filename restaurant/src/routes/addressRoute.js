const express = require("express");
const { authMiddleware } = require("../middleware/auth");
const {
  fetchMyAddress,
  addAddress,
  deleteAddress,
} = require("../controller/address");
const router = express.Router();

router.get("/my", authMiddleware, fetchMyAddress);
router.post("/add", authMiddleware, addAddress);
router.delete("/delete/:addressId", authMiddleware, deleteAddress);

module.exports = router;

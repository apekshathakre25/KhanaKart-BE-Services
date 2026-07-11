const express = require("express");
const {
  addToCart,
  fetchMyCart,
  incrementCart,
  decrementCart,
  clearCart,
} = require("../controller/cart");
const { authMiddleware } = require("../middleware/auth");

const router = express.Router();

router.post("/add", authMiddleware, addToCart);
router.get("/my", authMiddleware, fetchMyCart);
router.put("/increment", authMiddleware, incrementCart);
router.put("/decrement", authMiddleware, decrementCart);
router.delete("/clear", authMiddleware, clearCart);

module.exports = router;

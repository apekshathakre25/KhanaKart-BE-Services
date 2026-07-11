const expres = require("express")
const router = expres.Router()
const { fetchItem, addItem, deleteMenuItem, toggleAvailability } = require("../controller/menuItem");
const { authMiddleware, isSeller } = require("../middleware/auth");
const uploadFile = require("../middleware/multer");

router.get("/all", authMiddleware, fetchItem)
router.post("/new", authMiddleware, isSeller, uploadFile, addItem)
router.put("/toggle/:itemId", authMiddleware, isSeller, toggleAvailability)
router.delete("/delete/:itemId", authMiddleware, isSeller, deleteMenuItem)

module.exports = router;
const jwt = require("jsonwebtoken");
const pool = require("../config/connectToDb");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Token not found" });
    }

    const token = authHeader.split("Bearer ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded) {
      return res.status(400).json({ message: "Invalid token" });
    }

    const { id } = decoded;

    const user = await pool.query("SELECT * FROM auth WHERE id = $1", [id]);

    if (user.rows.length === 0) {
      return res.status(400).json({ message: "User not found" });
    }

    req.user = user.rows[0];

    next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Unauthorized", error: error.message });
  }
};

module.exports = {
  authMiddleware,
};

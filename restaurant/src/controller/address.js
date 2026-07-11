const pool = require("../config/connectToDb");

const addAddress = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(401).json({ message: "User not found" });
    }

    const { phone, formatted_address, latitude, longitude } = req.body;

    if (!phone || !formatted_address || !latitude || !longitude) {
      return res.status(400).json({
        message:
          "Phone, formatted_address, latitude and longitude are required.",
      });
    }

    const insertAddress = await pool.query(
      `INSERT INTO address
      (user_id, phone, formatted_address, latitude, longitude)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [id, phone, formatted_address, latitude, longitude],
    );

    return res.status(201).json({
      message: "Address added successfully",
      address: insertAddress.rows[0],
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

const fetchMyAddress = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(401).json({ message: "User not found" });
    }

    const address = await pool.query(
      `SELECT * FROM address WHERE user_id = $1 ORDER BY id DESC`,
      [id],
    );

    return res.status(200).json({
      message: "Address fetched successfully",
      addresses: address.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};

const deleteAddress = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(401).json({ message: "User not found" });
    }

    const { addressId } = req.params;

    if (!addressId) {
      return res.status(400).json({ message: "Address id is required" });
    }

    const address = await pool.query(
      `DELETE FROM address
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [addressId, id],
    );

    if (address.rows.length === 0) {
      return res.status(404).json({
        message: "No address found",
      });
    }

    return res.status(200).json({
      message: "Address deleted successfully",
      deletedAddress: address.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  addAddress,
  fetchMyAddress,
  deleteAddress,
};

const axios = require("axios");
const jwt = require("jsonwebtoken");
const pool = require("../config/connectToDb");
const getBuffer = require("../config/datauri");

const addRestaurant = async (req, res) => {
  try {
    const { id } = req.user;

    const owner = await pool.query(
      `SELECT * FROM restaurant WHERE owner_id = $1`,
      [id],
    );

    if (owner.rows.length > 0) {
      return res.status(400).json({
        message: "This owner already has a restaurant",
      });
    }

    let { name, description, phone, latitude, longitude, formattedAddress } =
      req.body || {};

    latitude = Number(latitude);
    longitude = Number(longitude);

    if (!name || !phone || Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return res.status(400).json({
        message: "All fields are mandatory",
      });
    }

    const file = req.file;

    if (!file) {
      return res.status(400).json({
        message: "Restaurant image is mandatory",
      });
    }

    const fileBuffer = getBuffer(file);

    if (!fileBuffer?.content) {
      return res.status(500).json({
        message: "Failed to create file buffer",
      });
    }

    const { data: uploadResult } = await axios.post(
      `${process.env.UTILS_SERVICE}/api/upload`,
      {
        buffer: fileBuffer.content,
      },
    );

    const image_url = uploadResult.uri;

    const restaurant = await pool.query(
      `INSERT INTO restaurant
      (
        owner_id,
        name,
        description,
        phone,
        latitude,
        longitude,
        image_url,
        formattedadress
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        id,
        name,
        description,
        phone,
        latitude,
        longitude,
        image_url,
        formattedAddress,
      ],
    );

    return res.status(201).json({
      message: "Restaurant added successfully",
      restaurant: restaurant.rows[0],
    });
  } catch (error) {
    console.error("Add Restaurant Error:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const fetchMyRestaurant = async (req, res) => {
  try {
    const { id } = req.user;

    const allRestro = await pool.query(
      `SELECT * FROM restaurant WHERE owner_id = $1`,
      [id],
    );

    if (allRestro.rows.length === 0) {
      return res.status(200).json({
        message: "You do not have any restaurant.",
        restaurant: null,
      });
    }

    if (!req.user.restroId) {
      const token = jwt.sign(
        {
          id,
          restroId: allRestro.rows[0].id,
        },
        process.env.JWT_SECRET,
        {
          expiresIn: "7d",
        },
      );

      return res.status(200).json({
        restaurant: allRestro.rows[0],
        restaurants: allRestro.rows,
        token,
      });
    }

    return res.status(200).json({
      restaurant: allRestro.rows[0],
      restaurants: allRestro.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  addRestaurant,
  fetchMyRestaurant,
};

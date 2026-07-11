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
        formatted_address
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

const updateRestaurantStatus = async (req, res) => {
  try {

    const { id } = req.user
    const { status } = req.body;

    if (typeof status !== "boolean") {
      return res.status(400).json({
        message: "Status must be a boolean",
      });
    }

    const isRestaurantExist = await pool.query(
      'SELECT * FROM restaurant WHERE owner_id=$1', [id]
    )

    if (isRestaurantExist.rows.length === 0) {
      return res.status(404).json({
        message: "No Restaurant Found",
      });
    }

    const updatedRestaurant = await pool.query(
      'UPDATE RESTAURANT set is_open=$1 WHERE owner_id=$2 RETURNING *', [status, id]
    )


    return res.status(200).json({
      message: "Restaurant status updated successfully",
      restaurant: updatedRestaurant.rows[0],
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }

}

const updateRestaurant = async (req, res) => {
  try {
    const { id } = req.user;
    const { name, description } = req.body;

    const restaurant = await pool.query(
      "SELECT * FROM restaurant WHERE owner_id = $1",
      [id]
    );

    if (restaurant.rows.length === 0) {
      return res.status(404).json({
        message: "No Restaurant Found",
      });
    }

    const updatedRestaurant = await pool.query(
      `UPDATE restaurant
       SET
         name = COALESCE($1, name),
         description = COALESCE($2, description)
       WHERE owner_id = $3
       RETURNING *`,
      [name, description, id]
    );

    return res.status(200).json({
      message: "Restaurant updated successfully",
      restaurant: updatedRestaurant.rows[0],
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};


const getNearByRestaurant = async (req, res) => {
  try {
    const { latitude, longitude, radius = 5000, search = "" } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        message: "Latitude and Longitude are required",
      });
    }

    const query = `
      SELECT *,
        ROUND((distance / 1000)::numeric, 2) AS distance_km
      FROM (
        SELECT *,
          (
            6371000 * acos(
              cos(radians($1)) *
              cos(radians(latitude)) *
              cos(radians(longitude) - radians($2)) +
              sin(radians($1)) *
              sin(radians(latitude))
            )
          ) AS distance
        FROM restaurant
        WHERE is_verified = true
          AND name ILIKE $3
      ) AS restaurant_with_distance
      WHERE distance <= $4
      ORDER BY distance ASC;
    `;

    const restaurants = await pool.query(query, [
      Number(latitude),
      Number(longitude),
      `%${search}%`,
      Number(radius),
    ]);

    return res.status(200).json({
      message: "Restaurants fetched successfully",
      count: restaurants.rows.length,
      restaurants: restaurants.rows,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

const fetchSingleRestaurant = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const restaurant = await pool.query(
      `SELECT * FROM restaurant WHERE id = $1`,
      [restaurantId]
    );

    if (restaurant.rows.length === 0) {
      return res.status(404).json({
        message: "Restaurant does not exist",
      });
    }

    return res.status(200).json({
      message: "Restaurant fetched successfully",
      restaurant: restaurant.rows[0],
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
  updateRestaurantStatus,
  updateRestaurant,
  getNearByRestaurant,
  fetchSingleRestaurant
};

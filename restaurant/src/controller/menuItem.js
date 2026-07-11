const pool = require("../config/connectToDb");
const getBuffer = require("../config/datauri");
const axios = require("axios");

const addItem = async (req, res) => {
    try {
        const { id } = req.user;
        const { name, description, price } = req.body;

        if (!name || !price) {
            return res.status(400).json({
                message: "Name and Price are required",
            });
        }

        const isRestaurantExist = await pool.query(
            "SELECT * FROM restaurant WHERE owner_id = $1",
            [id]
        );

        if (isRestaurantExist.rows.length === 0) {
            return res.status(404).json({
                message: "No restaurant found",
            });
        }

        const file = req.file;

        if (!file) {
            return res.status(400).json({
                message: "Menu item image is mandatory",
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
            }
        );

        const image = uploadResult.uri;
        const restaurant_id = isRestaurantExist.rows[0].id;

        const item = await pool.query(
            `INSERT INTO menu_items
      (
        name,
        description,
        price,
        image,
        restaurant_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
            [name, description, price, image, restaurant_id]
        );

        return res.status(201).json({
            message: "Menu item added successfully",
            menuItem: item.rows[0],
        });
    } catch (error) {
        console.error("Add Menu Item Error:", error);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};


const fetchItem = async (req, res) => {
    try {
        const { id } = req.user;
        let { restaurantId } = req.query;


        if (!restaurantId) {
            const ownedRestaurant = await pool.query(
                "SELECT id FROM restaurant WHERE owner_id = $1",
                [id]
            );

            if (ownedRestaurant.rows.length === 0) {
                return res.status(404).json({
                    message: "No Restaurant Found",
                });
            }

            restaurantId = ownedRestaurant.rows[0].id;
        }

        const items = await pool.query(
            "SELECT * FROM menu_items WHERE restaurant_id = $1",
            [restaurantId]
        );

        return res.status(200).json({
            message: "All items fetched successfully",
            menuItems: items.rows,
        });
    } catch (error) {
        console.error("Fetch Menu Items Error:", error);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};


const deleteMenuItem = async (req, res) => {
    try {
        const { id } = req.user;
        const { itemId } = req.params;

        const restaurant = await pool.query(
            "SELECT * FROM restaurant WHERE owner_id = $1",
            [id]
        );

        if (restaurant.rows.length === 0) {
            return res.status(404).json({
                message: "No Restaurant Found",
            });
        }

        const restaurant_id = restaurant.rows[0].id;

        const deletedItem = await pool.query(
            `DELETE FROM menu_items
       WHERE id = $1 AND restaurant_id = $2
       RETURNING *`,
            [itemId, restaurant_id]
        );

        if (deletedItem.rows.length === 0) {
            return res.status(404).json({
                message: "Menu item not found",
            });
        }

        return res.status(200).json({
            message: "Item deleted successfully",
            menuItem: deletedItem.rows[0],
        });
    } catch (error) {
        console.error("Delete Menu Item Error:", error);

        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};

const toggleAvailability = async (req, res) => {
    try {
        const { id } = req.user;
        const { itemId } = req.params;


        const isRestaurantExist = await pool.query(
            "SELECT * FROM restaurant WHERE owner_id = $1",
            [id]
        );

        if (isRestaurantExist.rows.length === 0) {
            return res.status(404).json({
                message: "No Restaurant Found",
            });
        }

        const isItemExist = await pool.query(
            "SELECT * FROM menu_items WHERE id = $1 AND restaurant_id = $2",
            [itemId, isRestaurantExist.rows[0].id]
        );

        if (isItemExist.rows.length === 0) {
            return res.status(404).json({
                message: "Menu item not found",
            });
        }

        const updatedItem = await pool.query(
            "UPDATE menu_items SET is_available = NOT is_available WHERE id = $1 RETURNING *",
            [itemId]
        );

        return res.status(200).json({
            message: "Item availability toggled successfully",
            menuItem: updatedItem.rows[0],
        });
    } catch (error) {
        console.error("Toggle Availability Error:", error);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
}


module.exports = {
    addItem,
    fetchItem,
    deleteMenuItem,
    toggleAvailability,
    
};
const pool = require("../config/connectToDb");

const addToCart = async (req, res) => {
  try {
    const { id } = req.user;
    const { restaurant_id, items_id } = req.body;

    if (!id) {
      return res.status(401).json({
        message: "Please login to add items to the cart.",
      });
    }

    if (!restaurant_id || !items_id) {
      return res.status(400).json({
        message: "Restaurant ID and Item ID are required.",
      });
    }

    // Check if cart contains items from another restaurant
    const differentRestaurant = await pool.query(
      `SELECT 1
       FROM cart
       WHERE user_id = $1
       AND restaurant_id <> $2
       LIMIT 1`,
      [id, restaurant_id],
    );

    if (differentRestaurant.rows.length > 0) {
      return res.status(400).json({
        message:
          "Your cart contains items from another restaurant. Please clear your cart first.",
      });
    }

    // Check if the item already exists in the cart
    const existItem = await pool.query(
      `SELECT *
       FROM cart
       WHERE user_id = $1
       AND items_id = $2`,
      [id, items_id],
    );

    // If item exists, increase quantity
    if (existItem.rows.length > 0) {
      const updatedCart = await pool.query(
        `UPDATE cart
         SET quantity = quantity + 1,
             updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $1
         AND items_id = $2
         RETURNING *`,
        [id, items_id],
      );

      return res.status(200).json({
        message: "Item quantity updated successfully.",
        cart: updatedCart.rows[0],
      });
    }

    // Insert new item into cart
    const newCartItem = await pool.query(
      `INSERT INTO cart
      (user_id, restaurant_id, items_id, quantity)
      VALUES ($1, $2, $3, $4)
      RETURNING *`,
      [id, restaurant_id, items_id, 1],
    );

    return res.status(201).json({
      message: "Item added to cart successfully.",
      cart: newCartItem.rows[0],
    });
  } catch (error) {
    console.error("Add To Cart Error:", error);

    return res.status(500).json({
      message: "Internal Server Error.",
    });
  }
};

const fetchMyCart = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(401).json({
        message: "Please login first.",
      });
    }

    const cartItems = await pool.query(
      `SELECT
          c.id AS cart_id,
          c.quantity,
          c.created_at,
          c.updated_at,

          m.id AS item_id,
          m.name AS item_name,
          m.price,
          m.image,

          r.id AS restaurant_id,
          r.name AS restaurant_name,
          r.formatted_address,
          r.image_url AS restaurant_image,
          r.is_open AS restaurant_open

       FROM cart c
       INNER JOIN menu_items m
       ON c.items_id = m.id

       INNER JOIN restaurant r
       ON c.restaurant_id = r.id

       WHERE c.user_id = $1`,
      [id],
    );

    let subtotal = 0;
    let totalQuantity = 0;

    cartItems.rows.forEach((item) => {
      subtotal += Number(item.price) * item.quantity;
      totalQuantity += Number(item.quantity);
    });

    return res.status(200).json({
      success: true,
      cartLength: totalQuantity,
      subtotal,
      cart: cartItems.rows,
    });
  } catch (error) {
    console.error("Fetch Cart Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
    });
  }
};

const incrementCart = async (req, res) => {
  try {
    const { id } = req.user;
    const { items_id } = req.body;

    if (!id) {
      return res.status(404).json({ message: "User not found" });
    }

    const cartItem = await pool.query(
      `SELECT * FROM cart WHERE user_id = $1 AND items_id = $2`,
      [id, items_id],
    );

    if (cartItem.rows.length === 0) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    const updatedCart = await pool.query(
      `UPDATE cart
       SET quantity = quantity + 1
       WHERE user_id = $1 AND items_id = $2
       RETURNING *`,
      [id, items_id],
    );

    return res.status(200).json({
      message: "Quantity updated successfully",
      cart: updatedCart.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const decrementCart = async (req, res) => {
  try {
    const { id } = req.user;
    const { items_id } = req.body;

    if (!id) {
      return res.status(404).json({ message: "User not found" });
    }

    const cartItem = await pool.query(
      `SELECT * FROM cart WHERE user_id = $1 AND items_id = $2`,
      [id, items_id],
    );

    if (cartItem.rows.length === 0) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    if (cartItem.rows[0].quantity === 1) {
      await pool.query(
        `DELETE FROM cart WHERE user_id = $1 AND items_id = $2`,
        [id, items_id],
      );

      return res.status(200).json({
        message: "Item removed from cart",
      });
    }

    const updatedCart = await pool.query(
      `UPDATE cart
       SET quantity = quantity - 1
       WHERE user_id = $1 AND items_id = $2
       RETURNING *`,
      [id, items_id],
    );

    return res.status(200).json({
      message: "Cart quantity decreased successfully",
      cart: updatedCart.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const clearCart = async (req, res) => {
  try {
    const { id } = req.user;

    if (!id) {
      return res.status(404).json({ message: "User not found" });
    }

    const deleteCart = await pool.query(
      `DELETE FROM cart
       WHERE user_id = $1
       RETURNING *`,
      [id],
    );

    if (deleteCart.rows.length === 0) {
      return res.status(400).json({
        message: "There is nothing in the cart",
      });
    }

    return res.status(200).json({
      message: "Cart successfully cleared",
      deletedItems: deleteCart.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  addToCart,
  fetchMyCart,
  incrementCart,
  decrementCart,
  clearCart,
};

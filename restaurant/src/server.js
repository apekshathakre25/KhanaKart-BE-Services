const dotenv = require("dotenv");

dotenv.config();
const express = require("express");
const cors = require("cors");
const connectToDb = require("../src/config/connectToDb");
const restaurant = require("../src/routes/restaurant");
const item = require("../src/routes/itemRoute");
const cart = require("../src/routes/cartRoute");
const address = require("../src/routes/addressRoute");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT;

app.use("/restaurant", restaurant);
app.use("/item", item);
app.use("/cart", cart);
app.use("/address", address);

connectToDb
  .connect()
  .then(() => {
    console.log("DB connected");

    app.listen(PORT, () => {
      console.log(`Restaurant service successfully started on PORT:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("DB connection failed:", err);
  });

const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cloudinary = require("cloudinary").v2;
const fileRouter = require("../src/routes/upload");
const cors = require("cors");

const app = express();

app.use(cors());

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_SECRET_KEY } = process.env;

if (!CLOUD_SECRET_KEY || !CLOUD_API_KEY || !CLOUD_NAME) {
  throw new Error(
    "CLOUD_NAME, CLOUD_API_KEY and CLOUD_SECRET_KEY are required",
  );
}

cloudinary.config({
  cloud_name: CLOUD_NAME,
  api_key: CLOUD_API_KEY,
  api_secret: CLOUD_SECRET_KEY,
});

app.use("/api", fileRouter);

const PORT = process.env.PORT || 3005;

app.listen(PORT, () => {
  console.log(`Utils service successfully started on PORT: ${PORT}`);
});

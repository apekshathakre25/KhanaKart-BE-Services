const cloudinary = require("cloudinary").v2;


const uploadFile = async (req, res) => {
  try {
    const { buffer } = req.body || {};

    if (!buffer) {
      return res.status(400).json({
        message: "Buffer is required",
      });
    }

    const cloudResponse = await cloudinary.uploader.upload(buffer);

    return res.status(200).json({
      uri: cloudResponse.secure_url,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Upload failed",
      error: error.message,
    });
  }
};

module.exports = { uploadFile };

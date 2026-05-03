const pool = require("../config/connectToDb");
const jwt = require("jsonwebtoken");
const oauth2Client = require("../config/googleConfig");

const Login = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res
        .status(400)
        .json({ message: "Google authorization code is required" });
    }

    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const userRes = await oauth2Client.request({
      url: "https://www.googleapis.com/oauth2/v2/userinfo",
    });

    const { id: google_id, name, email, picture } = userRes.data;

    if (!google_id || !email) {
      return res.status(400).json({ message: "Google authentication failed" });
    }

    let user = await pool.query("SELECT * FROM auth WHERE google_id = $1", [
      google_id,
    ]);

    if (user.rows.length === 0) {
      user = await pool.query(
        `INSERT INTO auth (name, email, picture, google_id)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [name, email, picture, google_id],
      );
    }

    const token = jwt.sign({ id: user.rows[0].id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    return res.status(200).json({
      message: "Login successful",
      data: user.rows[0],
      token,
    });
  } catch (error) {
    console.log("Login error:", error);

    const googleError = error.response?.data?.error || error.message;
    const googleDescription = error.response?.data?.error_description;

    return res.status(500).json({
      message: googleDescription || googleError || "Google login failed",
    });
  }
};

const AuthUserRole = async (req, res) => {
  const { email } = req.user;
  const allowedRole = ["customer", "rider", "seller"];
  try {
    const { role } = req.body;
    if (!role) {
      return res.status(400).json({ message: "Role cannot be empty" });
    }
    if (!allowedRole.includes(role)) {
      return res.status(400).json({ message: "Role is invalid" });
    }

    const user = await pool.query("SELECT * FROM auth where email=$1", [email]);
    if (user.rows.length === 0) {
      return res.status(400).json({ message: "User does not exist" });
    }
    const updateRole = await pool.query(
      "UPDATE auth set role = $1 where email = $2 returning *",
      [role, email],
    );

    return res
      .status(201)
      .json({ message: "Role Updated succesfully", data: updateRole.rows[0] });
  } catch (error) {
    return res.status(500).json(error.message);
  }
};

const profile = async (req, res) => {
  try {
    const user = req.user;
    return res
      .status(200)
      .json({ message: "Profile Fetched succesfully", user });
  } catch (error) {
    console.log(error.message);
  }
};

module.exports = {
  Login,
  AuthUserRole,
  profile,
};

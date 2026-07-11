const { Pool } = require("pg");

const connectToDb = new Pool({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Akshu@253007",
    database: "khanakart_db"
});


connectToDb.connect()
  .then(() => console.log("pg connected successfully"))
  .catch((err) => console.error("DB connection error:", err));

module.exports = connectToDb;
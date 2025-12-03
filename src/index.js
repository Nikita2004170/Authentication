import dotenv from "dotenv";
dotenv.config();
import app from "./app.js";
import connectDB from "./db/db.js";

connectDB()
  .then(()=>{
    const port = process.env.PORT || 3000;
  })
  .catch((error) => {
    console.error("Failed to connect to the database:", error);
    process.exit(1);
  });
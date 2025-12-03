import mongoose from "mongoose";
import dotenv from "dotenv";
const connectDB= async()=>{
    try{
mongoose.connect(process.env.MONGO_URI)
console.log("MongoDB connected successfully");
//console.log(process.env.MONGO_URI);
    }
    catch(error){
        console.error("MongoDB connection error:",error);
        process.exit(1);
    }
}

export default connectDB;
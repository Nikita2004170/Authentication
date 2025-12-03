import env from "dotenv";
import express from "express";
import cors from "cors";
import userrouter from "./routes/user.routes.js";
import { registerUser } from "./controllers/user.controllers.js";
import cookieParser from "cookie-parser";
import { loginUser } from "./controllers/user.controllers.js";
env.config({
    path:".env"
});
const app=express();
const port=process.env.PORT||3000;
//basic configuration
app.use(express.json({limit:"50mb"}));
app.use(express.urlencoded({extended:true, limit:"50mb"}));
app.use(express.static("public"));
app.use(cookieParser());
//core configuraion
app.use(cors({
    origin:process.env.CORS,
    Credential:true,
    methods:["GET","POST","PUT","DELETE"],
    allowedHeaders:["Content-Type","Authorization"]
}))
app.use("/api/v1", userrouter);
app.use("api/v1",userrouter);

app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
})
export default app;

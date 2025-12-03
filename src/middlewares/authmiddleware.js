//jwtverfication for protected routes
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { User } from "../models/user.models.js";
 export const jwtVerification=asyncHandler(async (req , res , next)=>{
const token =req.cookies?.accessToken||req.header("Authorization")?.replace("Bearer ","");
if(!token){
    throw new ApiError("401", "unauthorised access");
}
try{
const decodedToken= jwt.verify(token,process.env.ACCESS_TOKEN_SECRET);
const user= await User.findById(decodedToken._id).select(
   "-password -refreshTokens -emailVerificationToken -emailVerificationTokenExpiry",
);
if(!user){
        throw new ApiError("401", "invalid access token");
}
req.user=user;
next();
}
catch(error){
        throw new ApiError("500", "invalid access token ");

}
 });
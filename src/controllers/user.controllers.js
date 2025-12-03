import { User } from "../models/user.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { emailVerificationMailgen, passwordResetMailgen, sendMail } from "../utils/mail.js";
import { set } from "mongoose";
import jwt from "jsonwebtoken";
import crypto from "crypto";  

const generateAccessTokenAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId); // await DB call
    if (!user) {
      throw new ApiError(404, "User not found while generating tokens", []);
    }

    // call instance methods on the document
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    // persist refresh token to the schema field (refreshTokens)
    user.refreshTokens = refreshToken;
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (err) {
    throw new ApiError(
      500,
      "Something went wrong while generating access token",
      [],
    );
  }
};

export const registerUser = asyncHandler(async (req, res) => {
  const { userName, email, password } = req.body;
  console.log("hello");
  const existeduser = await User.findOne({
    $or: [{ email }, { userName }],
  }); // existeduser
  if (existeduser) {
    throw new ApiError(409, "User with email or username already exists", []);
  }
  const user = await User.create({
    userName,
    email,
    password,
    isEmailVerified: false,
  });

  console.log(user);

  // generateTemporaryToken returns unhashedToken, hashedToken, tokenExpiry
  const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();

  // set email verification fields correctly
  user.emailVerificationToken = hashedToken;
  user.emailVerificationTokenExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  await sendMail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgen(
      user.userName,
      `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`,
    ),
  });

  const createdUser = await User.findById(user._id).select(
  "-password -refreshTokens -forgotPasswordToken -forgotPasswordTokenExpiry -emailVerificationToken -emailVerificationTokenExpiry"
  );

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong while registering a user");
  }

  return res
    .status(201)
    .json(
      new ApiResponse(
        200,
        { user: createdUser },
        "User registered successfully and verification email has been sent on your email",
      ),
    );
}); // register user

export const loginUser = asyncHandler(async (req, res) => {
  const { userName, password } = req.body;

  const user = await User.findOne({ userName }); // await DB call
  if (!user) {
    throw new ApiError(404, "user not found", []);
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(404, "password is incorrect", []);
  }

  const { accessToken, refreshToken } = await generateAccessTokenAndRefreshToken(user._id);

  const cookieOptions = {
    httpOnly: true,
    secure: true,
  };

  const loggedUser = await User.findById(user._id).select(
    "-password -refreshTokens -emailVerificationToken -emailVerificationTokenExpiry",
  );

  if (!loggedUser) {
    throw new ApiError(500, "Something went wrong while logging in a user");
  }

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { user: loggedUser, accessToken, refreshToken },
        "user logged in successfully",
      ),
    );
});
export const logoutUser = asyncHandler(async(req , res)=>{
const user = await User.findByIdAndUpdate(
  req.user._id,
  { $set: { refreshToken: "" } },
  { new: true }
);

const options = {
  http: true,
  secure: true
}

if(!user){
  throw new ApiError(401,"user not found");}

  return res.status(200)
.clearCookie("accessToken",options)
.clearCookie("refreshToken", options)
.json(
  new ApiResponse(200,"userlogout successfully")
)


});
export const verifyEmail=asyncHandler(async(req ,res)=>{
 const {token}=req.params;
  const hashedToken=crypto
   .createHash("sha256")
   .update(token)
  .digest("hex");
  const user= await User.findOne({//findone user with
    emailVerificationToken:hashedToken,
    emailVerificationTokenExpiry:{$gt:Date.now()},
  });
  if(!user){
    throw new ApiError (400,"invalid or expired email verification token");
  }
  user.isEmailVerified=true;
  user.emailVerificationToken=undefined;
  user.emailVerificationTokenExpiry=undefined;
  await user.save({validateBeforeSave:false});
  return res.status(200).json(
    new ApiResponse(200,"email verified successfully")
  );

});
export const resendEmailVerification= asyncHandler(async(req ,res)=>{
  const user=await User.findById(req.user._id);
   if(!user){
    throw new ApiError (400,"user not found");
  }
  if(user.isEmailVerified){
    throw new ApiError(400,"email is already verified");
  }
  const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();

  // set email verification fields correctly
  user.emailVerificationToken = hashedToken;
  user.emailVerificationTokenExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  await sendMail({ //doubt
    email: user?.email,
    subject: "resend:please verify your email",
    mailgenContent: emailVerificationMailgen(
      user.userName,
      `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unhashedToken}`,
    ),
  });
  return res
    .status(201)
    .json(
      new ApiResponse(
        200,
        {} ,
        "verification email has been sent on your email",
      ),
    );

});
export const accessTokenGeneration=asyncHandler(async(req ,res)=>{
  const { refreshToken }= req.cookies;
  if(!refreshToken){
    throw new ApiError (401,"no refresh token in cookies");
  }
  const decodedToken=jwt.verify(refreshToken,process.env.REFRESH_TOKEN_SECRET);
  const user= await User.findById(decodedToken._id);
  if(!user){
    throw new ApiError (401,"invalid refresh token");
  }
  if(user.refreshTokens !==refreshToken){
    throw new ApiError (401,"refresh token mismatch");
  }
const options={
  httpOnly:true,
  secure:true,
}  
const {accessToken, refreshToken:newRefreshToken}=await generateAccessTokenAndRefreshToken(user._id) ;
refreshToken=newRefreshToken;

return res.status(200)
.cookie("accessToken",accessToken,options)
.cookie("refreshToken",refreshToken,options)
.json(
  new ApiResponse(200,
    {accessToken,refreshToken},
    "new access token generated successfully"
  )
);

 });
 export const forgotPasswordRequest= asyncHandler(async(req ,res)=>{
  const {email}=req.body;
  const user=await User.findOne({email})
  console.log(user);
   if(!user){
    throw new ApiError (400,"user not found");
  }
    const { unhashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
    user.forgotPasswordToken=hashedToken;
    user.forgotPasswordTokenExpiry=tokenExpiry;
      await user.save({ validateBeforeSave: false });

     await sendMail({
      email:user.email,
      subject:"No worry you can reset your password",
      mailgenContent:passwordResetMailgen(
        user.userName,
      `${req.protocol}://${req.get("host")}/api/v1/users/reset-password/${unhashedToken}`,
      )
         })
  return res
    .status(201)
    .json(
      new ApiResponse(
        200,
        { },
        "forgot  email has been sent on your email",
      ),
    );
  
 })
export const resetPassword=asyncHandler(async(req ,res)=>{
const {resetToken}=req.params;
  const hashedToken=crypto
   .createHash("sha256")
   .update(resetToken)
  .digest("hex");
  const user= await User.findOne({//findone user with
    forgotPasswordToken:hashedToken,
    forgotPasswordTokenExpiry:{$gt:Date.now()},
  });
  if(!user){
    throw new ApiError (400,"user not found");
  }
  user.password=req.body.password;
  user.forgotPasswordToken=undefined;
  user.forgotPasswordTokenExpiry=undefined;
  await user.save({validateBeforeSave:false});
  return res.status(200).json(
    new ApiResponse(200,"password reset successfully")
  );
})
export  const updatePassword=asyncHandler(async (req ,res)=>{
    const {oldpassword, newpassword}=req.body;
  const user=await User.findById (req.user._id);
  if(!user){
    throw new ApiError (400,"user not found");
  }
  const isPasswordValid=await user.isPasswordCorrect(oldpassword);
  if(!isPasswordValid){
    throw new ApiError (400,"old password is incorrect");
  }
  user.password=newpassword;
  await user.save({validateBeforeSave:false});
  return res.status(200).json(
    new ApiResponse(200,"password updated successfully")
  );
})



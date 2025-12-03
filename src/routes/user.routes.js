import { registerUser } from "../controllers/user.controllers.js";
import {loginUser, logoutUser ,verifyEmail,resendEmailVerification,accessTokenGeneration,forgotPasswordRequest,resetPassword,updatePassword} from "../controllers/user.controllers.js";
import { Router } from "express";
import { userValidator, forgotPasswordValidator ,resetPasswordValidator, userChangeCurrentPasswordValidator } from "../validator/user.validator.js";
import { validatorMiddleware } from "../middlewares/validator.middleware.js";
import {jwtVerification} from "../middlewares/authmiddleware.js";
const router=Router();
router.post("/register", userValidator(), validatorMiddleware,registerUser);
router.post("/login" , loginUser);
router.post("/logout",jwtVerification,logoutUser);//
router.get("/verify-email/:token", verifyEmail);
router.post("/resend-verification-email", jwtVerification, resendEmailVerification);//
router.post("/generate-access-token", jwtVerification, accessTokenGeneration);//
router.post("/forgot-password", forgotPasswordValidator(), validatorMiddleware, forgotPasswordRequest);
router.post("/reset-password/:resetToken", resetPasswordValidator(), validatorMiddleware, resetPassword);
router.put("/update-password", jwtVerification,  updatePassword);//

export default router;
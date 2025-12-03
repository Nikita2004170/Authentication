import { body, ExpressValidator } from "express-validator";
export const userValidator = ()=>{
    return  [
        body("userName")
        .trim()
        .notEmpty()
        .withMessage("Username is required")
        .isLength({ min: 3, max: 30 })
        .withMessage("Username must be between 3 and 30 characters long"),
        body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address"),
        body("password")
        .trim()
        .notEmpty()
        .withMessage("Password is required"),
    ]
}
export const forgotPasswordValidator = ()=>{
    return [
        body("email")
        .trim()
        .notEmpty()
        .withMessage("Email is required")
        .isEmail()
        .withMessage("Invalid email address"),
    ]
}
export const resetPasswordValidator = ()=>{
    return[
        body("password")
    .trim()
    .notEmpty()
    .withMessage("Password is required"),

    ]
}
export const userChangeCurrentPasswordValidator = () => {
  return [
    body("oldPassword").notEmpty().withMessage("Old password is required"),
    body("newPassword").notEmpty().withMessage("New password is required"),
  ];
};
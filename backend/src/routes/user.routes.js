import { Router } from "express";
import { loginUser, logoutUser, refreshAccessToken, registerUser } from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyUser } from "../middlewares/auth.middleware.js";
const router = Router()

router.post("/register", 
    upload.fields(
        [{
            name: "avatar",
            maxCount: 1
        },
        {
            name: "coverImage",
            maxCount: 1
        }]
    ),
    registerUser
)

router.post("/login", loginUser)

router.post("/logout", verifyUser, logoutUser)

router.post("/refresh-token", refreshAccessToken)

export default router;
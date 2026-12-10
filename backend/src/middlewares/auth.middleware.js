import jwt from "jsonwebtoken"
import { ApiError } from "../utils/ApiError.js"
import { user } from "../models/user.model.js"

const verifyUser = async (req, res, next) => {
    try {
        
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "")

        if (!token) {
            throw new ApiError(401, "Unauthorized Access")
        }

        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)

        const User = await user.findById(decoded._id).select("-password -refreshToken")

        req.user = User
        next()

    } catch (error) {
        throw new ApiError(401, error?.message || "Inavlid Access Token")
    }
}

export { verifyUser }
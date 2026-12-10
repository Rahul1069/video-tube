import { asyncHandler } from "../utils/AsyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { user } from "../models/user.model.js";
import { uploadOnImageKit } from "../utils/imagekit.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

const generateAccessAndRefreshToken = async (user_id) => {
    try {
        const User = await user.findById(user_id)

        const accessToken = User.generateAccessToken()
        const refreshToken = User.generateRefreshToken()

        User.refreshToken = refreshToken
        await User.save({ validateBeforeSave: false })

        return { accessToken, refreshToken }

    } catch (error) {
        throw new ApiError(500, "Something went wrong while generating access and refresh token")
    }
}

const registerUser = asyncHandler(async (req, res) => {
    const { username, email, password, fullName } = req.body;

    if ([username, email, password, fullName].some((field) => field?.trim() === "")) {
        throw new ApiError(400, "All fields are required")
    }

    const isUserAlreadyExit = await user.findOne({
        $or: [
            { username },
            { email }
        ]
    })

    if (isUserAlreadyExit) {
        throw new ApiError(409, "User with email or username already exist")
    }

    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    let coverImageLocalPath = req.files?.coverImage?.[0]?.path;
    // if (req.files && Array.isArray(req.files?.coverImage) && req.files?.coverImage.length > 0) {
    //     coverImageLocalPath = req.files.coverImage[0]?.path
    // }

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar is required")
    }

    const avatar = await uploadOnImageKit(avatarLocalPath);
    const coverImage = await uploadOnImageKit(coverImageLocalPath)

    if (!avatar) {
        throw new ApiError(400, "Avatar is required")
    }

    const User = await user.create({
        username,
        email,
        password,
        fullName,
        avatar: avatar?.url,
        coverImage: coverImage?.url || ""
    })

    const createdUser = await user.findById(User._id).select("-password -refreshToken")

    return res.status(201).json(
        new ApiResponse(201, createdUser, "User created successfully")
    )

})

const loginUser = asyncHandler(async (req, res) => {
    const { username, email, password } = req.body;

    if (!username && !email) {
        throw new ApiError(400, "username or email is required")
    }

    const User = await user.findOne({
        $or: [
            { username },
            { email }
        ]
    })

    if (!User) {
        throw new ApiError(404, "User does not exist")
    }

    const isValidPassword = await User.isPasswordCorrect(password);

    if (!isValidPassword) {
        throw new ApiError(401, "Invalid Credentials")
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(User._id)

    const loggedInUser = await user.findById(User._id).select("-password -refreshToken")

    const cookieOptions = {
        httpOnly: true,
        secure: true
    }

    res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(
        new ApiResponse(200, loggedInUser, "User logged in successfully")
    )
})

const logoutUser = asyncHandler( async (req, res) => {
    await user.findByIdAndUpdate(
        req.user._id,
        {
            refreshToken: ""
        }
    )

    const cookieOptions = {
        httpOnly: true,
        secure: true
    }

    res
    .status(200)
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json(
        new ApiResponse(200, {}, "User logged out successfully")
    )
} )

const refreshAccessToken = asyncHandler( async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    try {
        const decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
    
        const User = await user.findById(decoded._id)
    
        if (!User) {
            throw new ApiError(401, "Inavlid refresh token")
        }
    
        if (incomingRefreshToken !== User.refreshToken) {
            throw new ApiError(401, "Refresh token is expired");
        }
    
        const { refreshToken, accessToken } = await generateAccessAndRefreshToken(User._id)
    
        const cookieOptions = {
            httpOnly: true,
            secure: true
        }
    
        res
        .status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(200, { refreshToken, accessToken }, "Access token refreshed")
        )
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }

} )

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken
}
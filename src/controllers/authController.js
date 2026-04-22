import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateToken } from '../middlewares/auth.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

// Register new user
export const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
        $or:[{ email }]
    })
    if (existingUser) {
        throw new ApiError(400, 'User already exists with this email');
    }

    // Initialize cart data
    let cart = {};
    for (let i = 0; i < 300; i++) {
        cart[i] = 0;
    }

    // Create new user with cart
    const user = new User({
        name,
        email,
        password,
        cartData: cart
    });

    // Save user (password will be hashed by pre-save hook)
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    // Set cookie
    const cookieOptions = {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    };

    res.status(201)
       .cookie('token', token, cookieOptions)
       .json(new ApiResponse(201, {
           user: user.toJSON(),
           token
       }, 'User registered successfully'));
});

// Login user
export const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
        throw new ApiError(401, 'Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
        throw new ApiError(401, 'Account is deactivated. Please contact support.');
    }

    // Compare password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new ApiError(401, 'Invalid email or password');
    }

    // Update last login
    await user.updateLastLogin();

    // Generate token
    const token = generateToken(user._id);

    // Set cookie
    const cookieOptions = {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    };

    res.status(200)
       .cookie('token', token, cookieOptions)
       .json(new ApiResponse(200, {
           user: user.toJSON(),
           token
       }, 'Login successful'));
});

// Logout user
export const logoutUser = asyncHandler(async (req, res) => {
    res.status(200)
       .clearCookie('token')
       .json(new ApiResponse(200, null, 'Logout successful'));
});

// Get current user
export const getCurrentUser = asyncHandler(async (req, res) => {
    res.status(200).json(new ApiResponse(200, {
        user: req.user
    }, 'User retrieved successfully'));
});

// Update user profile
export const updateProfile = asyncHandler(async (req, res) => {
    const { name, email } = req.body;
    const userId = req.user._id;

    // Check if email is being changed and if it's already taken
    if (email && email !== req.user.email) {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            throw new ApiError(400, 'Email already exists');
        }
    }

    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { 
            ...(name && { name }),
            ...(email && { email })
        },
        { new: true, runValidators: true }
    );

    res.status(200).json(new ApiResponse(200, {
        user: updatedUser
    }, 'Profile updated successfully'));
});

// Change password
export const changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;

    // Get user with password
    const user = await User.findById(userId).select('+password');
    
    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
        throw new ApiError(400, 'Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.status(200).json(new ApiResponse(200, null, 'Password changed successfully'));
});

// Forgot password
export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, 'User not found with this email');
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // Create reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/api/auth/reset-password/${resetToken}`;

    // Email configuration
    const transporter = nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        auth: {
            user: process.env.EMAIL_USERNAME,
            pass: process.env.EMAIL_PASSWORD
        }
    });

    const message = `
        <h1>Password Reset Request</h1>
        <p>You have requested a password reset. Please click the link below to reset your password:</p>
        <a href="${resetUrl}" clicktracking=off>${resetUrl}</a>
        <p>This link will expire in 10 minutes.</p>
        <p>If you did not request this, please ignore this email.</p>
    `;

    try {
        await transporter.sendMail({
            from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
            to: user.email,
            subject: 'Password Reset Request',
            html: message
        });

        res.status(200).json(new ApiResponse(200, null, 'Password reset email sent'));
    } catch (error) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        throw new ApiError(500, 'Email could not be sent');
    }
});

// Reset password
export const resetPassword = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    // Hash token to compare with stored hash
    const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
        resetPasswordToken: resetTokenHash,
        resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
        throw new ApiError(400, 'Invalid or expired reset token');
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    // Generate new token
    const authToken = generateToken(user._id);

    // Set cookie
    const cookieOptions = {
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    };

    res.status(200)
       .cookie('token', authToken, cookieOptions)
       .json(new ApiResponse(200, {
           user: user.toJSON(),
           token: authToken
       }, 'Password reset successful'));
});

// Deactivate account
export const deactivateAccount = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    await User.findByIdAndUpdate(userId, { isActive: false });

    res.status(200)
       .clearCookie('token')
       .json(new ApiResponse(200, null, 'Account deactivated successfully'));
});
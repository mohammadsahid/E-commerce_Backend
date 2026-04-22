import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Generate JWT token
export const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

// Verify JWT token
export const verifyToken = asyncHandler(async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '') || 
                     req.cookies?.token;

        if (!token) {
            throw new ApiError(401, 'Access token is required');
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = await User.findById(decoded.userId).select('-password');

        if (!user) {
            throw new ApiError(401, 'Invalid access token');
        }

        if (!user.isActive) {
            throw new ApiError(401, 'User account is deactivated');
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            throw new ApiError(401, 'Invalid access token');
        }
        if (error.name === 'TokenExpiredError') {
            throw new ApiError(401, 'Access token expired');
        }
        throw error;
    }
});

// Check if user is admin
export const requireAdmin = asyncHandler(async (req, res, next) => {
    if (!req.user) {
        throw new ApiError(401, 'Authentication required');
    }

    if (req.user.role !== 'admin') {
        throw new ApiError(403, 'Admin access required');
    }

    next();
});

// Optional authentication (doesn't throw error if no token)
export const optionalAuth = asyncHandler(async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '') || 
                     req.cookies?.token;

        if (token) {
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
            const user = await User.findById(decoded.userId).select('-password');
            
            if (user && user.isActive) {
                req.user = user;
            }
        }
    } catch (error) {
        // Silently ignore authentication errors for optional auth
        console.log('Optional auth failed:', error.message);
    }
    
    next();
});

// Rate limiting for authentication endpoints
export const authRateLimit = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
    const attempts = new Map();

    return (req, res, next) => {
        const key = req.ip + req.path;
        const now = Date.now();
        const windowStart = now - windowMs;

        // Clean old attempts
        for (const [attemptKey, timestamp] of attempts.entries()) {
            if (timestamp < windowStart) {
                attempts.delete(attemptKey);
            }
        }

        // Count attempts in current window
        let attemptCount = 0;
        for (const [attemptKey, timestamp] of attempts.entries()) {
            if (attemptKey.startsWith(key) && timestamp >= windowStart) {
                attemptCount++;
            }
        }

        if (attemptCount >= maxAttempts) {
            return res.status(429).json({
                success: false,
                message: 'Too many authentication attempts. Please try again later.'
            });
        }

        // Record this attempt
        attempts.set(`${key}-${now}`, now);
        next();
    };
};
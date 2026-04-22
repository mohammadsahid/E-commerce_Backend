import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { ApiError } from './ApiError.js';

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Multer configuration for memory storage
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
    // Check file type
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new ApiError(400, 'Only image files are allowed'), false);
    }
};

// Multer upload configuration
export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 5 // Maximum 5 files
    }
});

// Upload single image to Cloudinary
export const uploadToCloudinary = async (buffer, folder = 'ecommerce') => {
    try {
        return new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream(
                {
                    folder,
                    resource_type: 'image',
                    transformation: [
                        { width: 800, height: 800, crop: 'limit' },
                        { quality: 'auto' },
                        { format: 'webp' }
                    ]
                },
                (error, result) => {
                    if (error) {
                        reject(new ApiError(500, 'Failed to upload image'));
                    } else {
                        resolve({
                            url: result.secure_url,
                            publicId: result.public_id
                        });
                    }
                }
            ).end(buffer);
        });
    } catch (error) {
        throw new ApiError(500, 'Failed to upload image');
    }
};

// Upload multiple images to Cloudinary
export const uploadMultipleToCloudinary = async (files, folder = 'ecommerce') => {
    try {
        const uploadPromises = files.map(file => 
            uploadToCloudinary(file.buffer, folder)
        );
        
        return await Promise.all(uploadPromises);
    } catch (error) {
        throw new ApiError(500, 'Failed to upload images');
    }
};

// Delete image from Cloudinary
export const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Error deleting image from Cloudinary:', error);
        throw new ApiError(500, 'Failed to delete image');
    }
};

// Middleware for handling single file upload
export const uploadSingle = (fieldName) => {
    return (req, res, next) => {
        upload.single(fieldName)(req, res, (err) => {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return next(new ApiError(400, 'File too large. Maximum size is 5MB'));
                }
                if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                    return next(new ApiError(400, 'Unexpected file field'));
                }
                return next(new ApiError(400, err.message));
            } else if (err) {
                return next(err);
            }
            next();
        });
    };
};

// Middleware for handling multiple file upload
export const uploadMultiple = (fieldName, maxCount = 5) => {
    return (req, res, next) => {
        upload.array(fieldName, maxCount)(req, res, (err) => {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return next(new ApiError(400, 'File too large. Maximum size is 5MB'));
                }
                if (err.code === 'LIMIT_FILE_COUNT') {
                    return next(new ApiError(400, `Too many files. Maximum ${maxCount} files allowed`));
                }
                if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                    return next(new ApiError(400, 'Unexpected file field'));
                }
                return next(new ApiError(400, err.message));
            } else if (err) {
                return next(err);
            }
            next();
        });
    };
};
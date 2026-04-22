import { body, param, query, validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

// Handle validation errors
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        const errorMessages = errors.array().map(error => ({
            field: error.path,
            message: error.msg,
            value: error.value
        }));
        
        throw new ApiError(400, 'Validation failed', errorMessages);
    }
    next();
};

// User validation rules
export const validateUserRegistration = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long'),
    
    handleValidationErrors
];

export const validateUserLogin = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    
    handleValidationErrors
];

// Product validation rules
export const validateProduct = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Product name must be between 2 and 100 characters'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Description cannot exceed 1000 characters'),
    
    body('category')
        .isIn(['men', 'women', 'kid'])
        .withMessage('Category must be one of: men, women, kid'),
    
    body('new_price')
        .isFloat({ min: 0 })
        .withMessage('New price must be a positive number'),
    
    body('old_price')
        .isFloat({ min: 0 })
        .withMessage('Old price must be a positive number'),
    
    body('stock')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Stock must be a non-negative integer'),
    
    handleValidationErrors
];

// Cart validation rules
export const validateCartItem = [
    body('productId')
        .isInt({ min: 1 })
        .withMessage('Product ID must be a positive integer'),
    
    body('quantity')
        .optional()
        .isInt({ min: 1, max: 10 })
        .withMessage('Quantity must be between 1 and 10'),
    
    handleValidationErrors
];

// Order validation rules
export const validateOrder = [
    body('items')
        .isArray({ min: 1 })
        .withMessage('Order must contain at least one item'),
    
    body('items.*.productId')
        .isInt({ min: 1 })
        .withMessage('Each item must have a valid product ID'),
    
    body('items.*.quantity')
        .isInt({ min: 1, max: 10 })
        .withMessage('Item quantity must be between 1 and 10'),
    
    body('shippingAddress.fullName')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters'),
    
    body('shippingAddress.address')
        .trim()
        .isLength({ min: 5, max: 200 })
        .withMessage('Address must be between 5 and 200 characters'),
    
    body('shippingAddress.city')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('City must be between 2 and 50 characters'),
    
    body('shippingAddress.zipCode')
        .matches(/^\d{5}(-\d{4})?$/)
        .withMessage('Please provide a valid ZIP code'),
    
    body('paymentMethod')
        .isIn(['credit_card', 'debit_card', 'paypal', 'stripe', 'cash_on_delivery'])
        .withMessage('Invalid payment method'),
    
    handleValidationErrors
];

// Parameter validation
export const validateObjectId = [
    param('id')
        .isMongoId()
        .withMessage('Invalid ID format'),
    
    handleValidationErrors
];

export const validateProductId = [
    param('productId')
        .isInt({ min: 1 })
        .withMessage('Product ID must be a positive integer'),
    
    handleValidationErrors
];

// Query validation
export const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    
    handleValidationErrors
];

export const validateSearch = [
    query('q')
        .optional()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Search query must be between 1 and 100 characters'),
    
    query('category')
        .optional()
        .isIn(['men', 'women', 'kid'])
        .withMessage('Category must be one of: men, women, kid'),
    
    query('minPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Minimum price must be a positive number'),
    
    query('maxPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Maximum price must be a positive number'),
    
    handleValidationErrors
];

// Password reset validation
export const validatePasswordReset = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email address'),
    
    handleValidationErrors
];

export const validateNewPassword = [
    body('token')
        .notEmpty()
        .withMessage('Reset token is required'),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    
    handleValidationErrors
];
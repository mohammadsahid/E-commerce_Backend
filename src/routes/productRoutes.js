import express from 'express';
import {
    getAllProducts,
    getProductById,
    searchProducts,
    getProductsByCategory,
    getNewCollections,
    getPopularProducts,
    getFeaturedProducts,
    addProductReview,
    getProductReviews,
    getRelatedProducts,
    createProduct,
    updateProduct,
    deleteProduct
} from '../controllers/productController.js';
import {
    validateProduct,
    validateProductId,
    validatePagination,
    validateSearch
} from '../middlewares/validation.js';
import { verifyToken, requireAdmin, optionalAuth } from '../middlewares/auth.js';

const router = express.Router();

// Public routes
router.get('/', validatePagination, getAllProducts);
router.get('/search', validateSearch, searchProducts);
router.get('/new-collections', getNewCollections);
router.get('/popular', getPopularProducts);
router.get('/featured', getFeaturedProducts);
router.get('/category/:category', validatePagination, getProductsByCategory);
router.get('/:productId', validateProductId, getProductById);
router.get('/:productId/reviews', validateProductId, validatePagination, getProductReviews);
router.get('/:productId/related', validateProductId, getRelatedProducts);

// Protected routes (require authentication)
router.post('/:productId/reviews', verifyToken, validateProductId, addProductReview);

// Admin routes
router.post('/', verifyToken, requireAdmin, validateProduct, createProduct);
router.put('/:productId', verifyToken, requireAdmin, validateProductId, validateProduct, updateProduct);
router.delete('/:productId', verifyToken, requireAdmin, validateProductId, deleteProduct);

export default router;
import express from 'express';
import {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getCartItemCount,
    syncCart
} from '../controllers/cartController.js';
import { validateCartItem } from '../middlewares/validation.js';
import { verifyToken } from '../middlewares/auth.js';

const router = express.Router();

// All cart routes require authentication
router.use(verifyToken);

router.get('/', getCart);
router.get('/count', getCartItemCount);
router.post('/add', validateCartItem, addToCart);
router.put('/update', validateCartItem, updateCartItem);
router.post('/remove', removeFromCart);
router.delete('/clear', clearCart);
router.post('/sync', syncCart);

export default router;
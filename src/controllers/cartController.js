import User from '../models/User.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Get user's cart
export const getCart = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const user = await User.findById(userId).select('cartData');
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Get cart items with product details
    const cartItems = [];
    const cartData = user.cartData || {};

    for (const [productId, quantity] of Object.entries(cartData)) {
        if (quantity > 0) {
            const product = await Product.findOne({ 
                id: parseInt(productId), 
                available: true 
            }).lean();
            
            if (product) {
                cartItems.push({
                    product,
                    quantity,
                    subtotal: product.new_price * quantity
                });
            }
        }
    }

    // Calculate totals
    const subtotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    res.status(200).json(new ApiResponse(200, {
        cartItems,
        summary: {
            itemCount,
            subtotal,
            shipping: 0, // Free shipping
            tax: 0, // No tax for now
            total: subtotal
        }
    }, 'Cart retrieved successfully'));
});

// Add item to cart
export const addToCart = asyncHandler(async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    const userId = req.user._id;

    // Validate product exists and is available
    const product = await Product.findOne({ 
        id: parseInt(productId), 
        available: true 
    });

    if (!product) {
        throw new ApiError(404, 'Product not found or unavailable');
    }

    // Check stock
    if (product.stock < quantity) {
        throw new ApiError(400, `Only ${product.stock} items available in stock`);
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Initialize cart if not exists
    if (!user.cartData) {
        user.cartData = {};
    }

    // Add to cart
    const currentQuantity = user.cartData[productId] || 0;
    const newQuantity = currentQuantity + quantity;

    // Check if total quantity exceeds stock
    if (newQuantity > product.stock) {
        throw new ApiError(400, `Cannot add ${quantity} items. Only ${product.stock - currentQuantity} more available`);
    }

    // Check maximum quantity per item (10)
    if (newQuantity > 10) {
        throw new ApiError(400, 'Maximum 10 items allowed per product');
    }

    user.cartData[productId] = newQuantity;
    await user.save();

    res.status(200).json(new ApiResponse(200, {
        productId: parseInt(productId),
        quantity: newQuantity,
        message: `${quantity} item(s) added to cart`
    }, 'Item added to cart successfully'));
});

// Update cart item quantity
export const updateCartItem = asyncHandler(async (req, res) => {
    const { productId, quantity } = req.body;
    const userId = req.user._id;

    if (quantity < 0) {
        throw new ApiError(400, 'Quantity cannot be negative');
    }

    if (quantity > 10) {
        throw new ApiError(400, 'Maximum 10 items allowed per product');
    }

    // Validate product exists
    const product = await Product.findOne({ 
        id: parseInt(productId), 
        available: true 
    });

    if (!product) {
        throw new ApiError(404, 'Product not found or unavailable');
    }

    // Check stock
    if (quantity > product.stock) {
        throw new ApiError(400, `Only ${product.stock} items available in stock`);
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Initialize cart if not exists
    if (!user.cartData) {
        user.cartData = {};
    }

    // Update quantity (0 means remove item)
    if (quantity === 0) {
        delete user.cartData[productId];
    } else {
        user.cartData[productId] = quantity;
    }

    await user.save();

    const message = quantity === 0 ? 'Item removed from cart' : 'Cart updated successfully';

    res.status(200).json(new ApiResponse(200, {
        productId: parseInt(productId),
        quantity,
        message
    }, message));
});

// Remove item from cart
export const removeFromCart = asyncHandler(async (req, res) => {
    const { productId } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Initialize cart if not exists
    if (!user.cartData) {
        user.cartData = {};
    }

    // Check if item exists in cart
    if (!user.cartData[productId] || user.cartData[productId] === 0) {
        throw new ApiError(400, 'Item not found in cart');
    }

    // Decrease quantity by 1
    user.cartData[productId] -= 1;

    // Remove item if quantity becomes 0
    if (user.cartData[productId] <= 0) {
        delete user.cartData[productId];
    }

    await user.save();

    res.status(200).json(new ApiResponse(200, {
        productId: parseInt(productId),
        quantity: user.cartData[productId] || 0
    }, 'Item removed from cart successfully'));
});

// Clear entire cart
export const clearCart = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Clear cart
    user.cartData = {};
    await user.save();

    res.status(200).json(new ApiResponse(200, null, 'Cart cleared successfully'));
});

// Get cart item count
export const getCartItemCount = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const user = await User.findById(userId).select('cartData');
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const cartData = user.cartData || {};
    const itemCount = Object.values(cartData).reduce((sum, quantity) => sum + quantity, 0);

    res.status(200).json(new ApiResponse(200, {
        itemCount
    }, 'Cart item count retrieved successfully'));
});

// Sync cart (for when user logs in and has local cart data)
export const syncCart = asyncHandler(async (req, res) => {
    const { cartData } = req.body;
    const userId = req.user._id;

    if (!cartData || typeof cartData !== 'object') {
        throw new ApiError(400, 'Invalid cart data');
    }

    const user = await User.findById(userId);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Validate all products in cart data
    const validatedCartData = {};
    
    for (const [productId, quantity] of Object.entries(cartData)) {
        if (quantity > 0) {
            const product = await Product.findOne({ 
                id: parseInt(productId), 
                available: true 
            });

            if (product) {
                // Ensure quantity doesn't exceed stock or maximum limit
                const validQuantity = Math.min(quantity, product.stock, 10);
                if (validQuantity > 0) {
                    validatedCartData[productId] = validQuantity;
                }
            }
        }
    }

    // Merge with existing cart data
    const existingCartData = user.cartData || {};
    const mergedCartData = { ...existingCartData };

    for (const [productId, quantity] of Object.entries(validatedCartData)) {
        const existingQuantity = mergedCartData[productId] || 0;
        const totalQuantity = existingQuantity + quantity;
        
        // Ensure total doesn't exceed limits
        mergedCartData[productId] = Math.min(totalQuantity, 10);
    }

    user.cartData = mergedCartData;
    await user.save();

    res.status(200).json(new ApiResponse(200, {
        cartData: mergedCartData
    }, 'Cart synced successfully'));
});
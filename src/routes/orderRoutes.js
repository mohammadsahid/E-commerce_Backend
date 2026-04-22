import express from 'express';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateOrder, validateObjectId, validatePagination } from '../middlewares/validation.js';
import { verifyToken, requireAdmin } from '../middlewares/auth.js';

const router = express.Router();

// All order routes require authentication
router.use(verifyToken);

// Create new order
const createOrder = asyncHandler(async (req, res) => {
    const { items, shippingAddress, paymentMethod, promoCode } = req.body;
    const userId = req.user._id;

    // Validate and calculate order totals
    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
        const product = await Product.findOne({ 
            id: item.productId, 
            available: true 
        });

        if (!product) {
            throw new ApiError(400, `Product with ID ${item.productId} not found or unavailable`);
        }

        if (product.stock < item.quantity) {
            throw new ApiError(400, `Insufficient stock for ${product.name}. Only ${product.stock} available`);
        }

        const itemTotal = product.new_price * item.quantity;
        subtotal += itemTotal;

        orderItems.push({
            product: product._id,
            productId: product.id,
            name: product.name,
            image: product.image,
            price: product.new_price,
            quantity: item.quantity,
            size: item.size,
            color: item.color
        });
    }

    // Calculate shipping (free for orders over $50)
    const shippingCost = subtotal >= 50 ? 0 : 10;
    
    // Calculate tax (8% for now)
    const tax = subtotal * 0.08;
    
    // Apply promo code discount (simplified)
    let discount = 0;
    if (promoCode) {
        // Add your promo code logic here
        if (promoCode === 'SAVE10') {
            discount = subtotal * 0.1; // 10% discount
        }
    }

    const total = subtotal + shippingCost + tax - discount;

    // Create order
    const order = new Order({
        user: userId,
        items: orderItems,
        shippingAddress,
        paymentMethod,
        subtotal,
        shippingCost,
        tax,
        discount,
        total,
        promoCode
    });

    await order.save();

    // Update product stock
    for (const item of items) {
        await Product.findOneAndUpdate(
            { id: item.productId },
            { $inc: { stock: -item.quantity } }
        );
    }

    // Clear user's cart
    await User.findByIdAndUpdate(userId, { cartData: {} });

    res.status(201).json(new ApiResponse(201, { order }, 'Order created successfully'));
});

// Get user's orders
const getUserOrders = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status;

    const orders = await Order.getByUser(userId, { status, limit });
    const total = await Order.countDocuments({ 
        user: userId,
        ...(status && { orderStatus: status })
    });

    const totalPages = Math.ceil(total / limit);

    res.status(200).json(new ApiResponse(200, {
        orders,
        pagination: {
            currentPage: page,
            totalPages,
            totalOrders: total,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    }, 'Orders retrieved successfully'));
});

// Get single order
const getOrderById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const userId = req.user._id;

    const order = await Order.findOne({ 
        _id: id, 
        user: userId 
    }).populate('items.product');

    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    res.status(200).json(new ApiResponse(200, { order }, 'Order retrieved successfully'));
});

// Cancel order
const cancelOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user._id;

    const order = await Order.findOne({ 
        _id: id, 
        user: userId 
    });

    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    if (!['pending', 'confirmed'].includes(order.orderStatus)) {
        throw new ApiError(400, 'Order cannot be cancelled at this stage');
    }

    // Restore product stock
    for (const item of order.items) {
        await Product.findOneAndUpdate(
            { id: item.productId },
            { $inc: { stock: item.quantity } }
        );
    }

    await order.updateStatus('cancelled', reason);

    res.status(200).json(new ApiResponse(200, { order }, 'Order cancelled successfully'));
});

// Admin: Get all orders
const getAllOrders = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const status = req.query.status;
    const skip = (page - 1) * limit;

    const filter = {};
    if (status) filter.orderStatus = status;

    const orders = await Order.find(filter)
                              .populate('user', 'name email')
                              .populate('items.product', 'name image')
                              .sort({ createdAt: -1 })
                              .skip(skip)
                              .limit(limit);

    const total = await Order.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json(new ApiResponse(200, {
        orders,
        pagination: {
            currentPage: page,
            totalPages,
            totalOrders: total,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    }, 'All orders retrieved successfully'));
});

// Admin: Update order status
const updateOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, notes, trackingNumber } = req.body;

    const order = await Order.findById(id);
    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    await order.updateStatus(status, notes);
    
    if (trackingNumber) {
        order.trackingNumber = trackingNumber;
        await order.save();
    }

    res.status(200).json(new ApiResponse(200, { order }, 'Order status updated successfully'));
});

// Routes
router.post('/', validateOrder, createOrder);
router.get('/', validatePagination, getUserOrders);
router.get('/:id', validateObjectId, getOrderById);
router.put('/:id/cancel', validateObjectId, cancelOrder);

// Admin routes
router.get('/admin/all', requireAdmin, validatePagination, getAllOrders);
router.put('/admin/:id/status', requireAdmin, validateObjectId, updateOrderStatus);

export default router;
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Get all products with pagination and filtering
export const getAllProducts = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { available: true };
    
    if (req.query.category) {
        filter.category = req.query.category;
    }
    
    if (req.query.featured === 'true') {
        filter.featured = true;
    }
    
    if (req.query.popular === 'true') {
        filter.popular = true;
    }

    // Price range filter
    if (req.query.minPrice || req.query.maxPrice) {
        filter.new_price = {};
        if (req.query.minPrice) filter.new_price.$gte = parseFloat(req.query.minPrice);
        if (req.query.maxPrice) filter.new_price.$lte = parseFloat(req.query.maxPrice);
    }

    // Build sort object
    let sort = { createdAt: -1 }; // Default sort by newest
    
    if (req.query.sort) {
        switch (req.query.sort) {
            case 'price_low':
                sort = { new_price: 1 };
                break;
            case 'price_high':
                sort = { new_price: -1 };
                break;
            case 'rating':
                sort = { 'rating.average': -1 };
                break;
            case 'popular':
                sort = { popular: -1, 'rating.average': -1 };
                break;
            case 'newest':
                sort = { createdAt: -1 };
                break;
            case 'oldest':
                sort = { createdAt: 1 };
                break;
        }
    }

    const products = await Product.find(filter)
                                  .sort(sort)
                                  .skip(skip)
                                  .limit(limit)
                                  .lean();

    const total = await Product.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.status(200).json(new ApiResponse(200, {
        products,
        pagination: {
            currentPage: page,
            totalPages,
            totalProducts: total,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    }, 'Products retrieved successfully'));
});

// Get single product by ID
export const getProductById = asyncHandler(async (req, res) => {
    const { productId } = req.params;

    const product = await Product.findOne({ 
        id: parseInt(productId), 
        available: true 
    }).populate('reviews.user', 'name');

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    res.status(200).json(new ApiResponse(200, { product }, 'Product retrieved successfully'));
});

// Search products
export const searchProducts = asyncHandler(async (req, res) => {
    const { q, category, minPrice, maxPrice, sort } = req.query;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    if (!q || q.trim().length === 0) {
        throw new ApiError(400, 'Search query is required');
    }

    const options = {
        category,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        limit,
        sort: sort ? { [sort]: -1 } : { createdAt: -1 }
    };

    const products = await Product.searchProducts(q.trim(), options);
    
    res.status(200).json(new ApiResponse(200, {
        products,
        searchQuery: q.trim(),
        resultsCount: products.length
    }, 'Search completed successfully'));
});

// Get products by category
export const getProductsByCategory = asyncHandler(async (req, res) => {
    const { category } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    if (!['men', 'women', 'kid'].includes(category)) {
        throw new ApiError(400, 'Invalid category');
    }

    const products = await Product.find({ 
        category, 
        available: true 
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await Product.countDocuments({ category, available: true });
    const totalPages = Math.ceil(total / limit);

    res.status(200).json(new ApiResponse(200, {
        products,
        category,
        pagination: {
            currentPage: page,
            totalPages,
            totalProducts: total,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    }, `${category} products retrieved successfully`));
});

// Get new collections
export const getNewCollections = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 8;
    
    const products = await Product.getNewCollections(limit);
    
    res.status(200).json(new ApiResponse(200, {
        products
    }, 'New collections retrieved successfully'));
});

// Get popular products
export const getPopularProducts = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 8;
    const category = req.query.category;
    
    let products;
    if (category) {
        products = await Product.find({ 
            category, 
            popular: true, 
            available: true 
        })
        .limit(limit)
        .sort({ 'rating.average': -1 });
    } else {
        products = await Product.getPopular(limit);
    }
    
    res.status(200).json(new ApiResponse(200, {
        products
    }, 'Popular products retrieved successfully'));
});

// Get featured products
export const getFeaturedProducts = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 8;
    
    const products = await Product.find({ 
        featured: true, 
        available: true 
    })
    .limit(limit)
    .sort({ createdAt: -1 });
    
    res.status(200).json(new ApiResponse(200, {
        products
    }, 'Featured products retrieved successfully'));
});

// Add product review
export const addProductReview = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user._id;

    const product = await Product.findOne({ id: parseInt(productId) });
    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    // Check if user already reviewed this product
    const existingReview = product.reviews.find(
        review => review.user.toString() === userId.toString()
    );

    if (existingReview) {
        throw new ApiError(400, 'You have already reviewed this product');
    }

    // Add review
    product.reviews.push({
        user: userId,
        rating,
        comment: comment || ''
    });

    // Update product rating
    await product.updateRating();

    res.status(201).json(new ApiResponse(201, {
        review: product.reviews[product.reviews.length - 1]
    }, 'Review added successfully'));
});

// Get product reviews
export const getProductReviews = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const product = await Product.findOne({ id: parseInt(productId) })
                                 .populate('reviews.user', 'name')
                                 .select('reviews rating');

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    // Paginate reviews
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const reviews = product.reviews
                           .sort((a, b) => new Date(b.date) - new Date(a.date))
                           .slice(startIndex, endIndex);

    const totalReviews = product.reviews.length;
    const totalPages = Math.ceil(totalReviews / limit);

    res.status(200).json(new ApiResponse(200, {
        reviews,
        rating: product.rating,
        pagination: {
            currentPage: page,
            totalPages,
            totalReviews,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1
        }
    }, 'Product reviews retrieved successfully'));
});

// Get related products
export const getRelatedProducts = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const limit = parseInt(req.query.limit) || 4;

    const product = await Product.findOne({ id: parseInt(productId) });
    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    // Find products in same category, excluding current product
    const relatedProducts = await Product.find({
        category: product.category,
        id: { $ne: product.id },
        available: true
    })
    .limit(limit)
    .sort({ 'rating.average': -1 });

    res.status(200).json(new ApiResponse(200, {
        products: relatedProducts
    }, 'Related products retrieved successfully'));
});

// Admin: Create product
export const createProduct = asyncHandler(async (req, res) => {
    const productData = req.body;

    // Generate unique product ID
    const lastProduct = await Product.findOne().sort({ id: -1 });
    const newId = lastProduct ? lastProduct.id + 1 : 1;

    const product = new Product({
        ...productData,
        id: newId
    });

    await product.save();

    res.status(201).json(new ApiResponse(201, { product }, 'Product created successfully'));
});

// Admin: Update product
export const updateProduct = asyncHandler(async (req, res) => {
    const { productId } = req.params;
    const updateData = req.body;

    const product = await Product.findOneAndUpdate(
        { id: parseInt(productId) },
        updateData,
        { new: true, runValidators: true }
    );

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    res.status(200).json(new ApiResponse(200, { product }, 'Product updated successfully'));
});

// Admin: Delete product
export const deleteProduct = asyncHandler(async (req, res) => {
    const { productId } = req.params;

    const product = await Product.findOneAndDelete({ id: parseInt(productId) });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    res.status(200).json(new ApiResponse(200, null, 'Product deleted successfully'));
});
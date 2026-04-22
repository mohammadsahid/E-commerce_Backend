import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    id: {
        type: Number,
        required: [true, 'Product ID is required'],
        unique: true
    },
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        minlength: [2, 'Product name must be at least 2 characters long'],
        maxlength: [100, 'Product name cannot exceed 100 characters']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    image: {
        type: String,
        required: [true, 'Product image is required']
    },
    images: [{
        type: String
    }],
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['men', 'women', 'kid'],
        lowercase: true
    },
    subcategory: {
        type: String,
        trim: true
    },
    brand: {
        type: String,
        trim: true
    },
    new_price: {
        type: Number,
        required: [true, 'New price is required'],
        min: [0, 'Price cannot be negative']
    },
    old_price: {
        type: Number,
        required: [true, 'Old price is required'],
        min: [0, 'Price cannot be negative']
    },
    discount: {
        type: Number,
        default: 0,
        min: [0, 'Discount cannot be negative'],
        max: [100, 'Discount cannot exceed 100%']
    },
    sizes: [{
        type: String,
        enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
    }],
    colors: [{
        type: String
    }],
    stock: {
        type: Number,
        default: 0,
        min: [0, 'Stock cannot be negative']
    },
    available: {
        type: Boolean,
        default: true
    },
    featured: {
        type: Boolean,
        default: false
    },
    popular: {
        type: Boolean,
        default: false
    },
    tags: [{
        type: String,
        trim: true
    }],
    rating: {
        average: {
            type: Number,
            default: 0,
            min: [0, 'Rating cannot be negative'],
            max: [5, 'Rating cannot exceed 5']
        },
        count: {
            type: Number,
            default: 0
        }
    },
    reviews: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },
        comment: {
            type: String,
            trim: true
        },
        date: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true
});

// Calculate discount percentage
productSchema.virtual('discountPercentage').get(function() {
    if (this.old_price > this.new_price) {
        return Math.round(((this.old_price - this.new_price) / this.old_price) * 100);
    }
    return 0;
});

// Check if product is in stock
productSchema.virtual('inStock').get(function() {
    return this.available && this.stock > 0;
});

// Update rating when new review is added
productSchema.methods.updateRating = function() {
    if (this.reviews.length > 0) {
        const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
        this.rating.average = totalRating / this.reviews.length;
        this.rating.count = this.reviews.length;
    } else {
        this.rating.average = 0;
        this.rating.count = 0;
    }
    return this.save();
};

// Static method to get products by category
productSchema.statics.getByCategory = function(category, limit = 10) {
    return this.find({ category, available: true })
               .limit(limit)
               .sort({ createdAt: -1 });
};

// Static method to get popular products
productSchema.statics.getPopular = function(limit = 8) {
    return this.find({ popular: true, available: true })
               .limit(limit)
               .sort({ 'rating.average': -1 });
};

// Static method to get new collections
productSchema.statics.getNewCollections = function(limit = 8) {
    return this.find({ available: true })
               .limit(limit)
               .sort({ createdAt: -1 });
};

// Static method to search products
productSchema.statics.searchProducts = function(query, options = {}) {
    const searchRegex = new RegExp(query, 'i');
    const filter = {
        available: true,
        $or: [
            { name: searchRegex },
            { description: searchRegex },
            { brand: searchRegex },
            { tags: { $in: [searchRegex] } }
        ]
    };

    if (options.category) {
        filter.category = options.category;
    }

    if (options.minPrice || options.maxPrice) {
        filter.new_price = {};
        if (options.minPrice) filter.new_price.$gte = options.minPrice;
        if (options.maxPrice) filter.new_price.$lte = options.maxPrice;
    }

    return this.find(filter)
               .limit(options.limit || 20)
               .sort(options.sort || { createdAt: -1 });
};

// Ensure virtual fields are serialized
productSchema.set('toJSON', { virtuals: true });

const Product = mongoose.model('Product', productSchema);

export default Product;
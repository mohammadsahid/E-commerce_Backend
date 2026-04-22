import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import { connectDB } from './src/db/connectDB.js';
import routes from './src/routes/index.js';
import { errorHandler, notFound } from './src/middlewares/errorHandler.js';

// Load environment variables
dotenv.config();

// Create Express app
const app = express();
const PORT = process.env.PORT || 4000;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.'
    }
});
app.use('/api', limiter);

// CORS configuration
const corsOptions = {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined'));
}

// Health check endpoint
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'E-commerce API is running successfully! 🚀',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString()
    });
});

// API routes
app.use('/api', routes);

// Legacy routes for backward compatibility
app.get('/allproducts', async (req, res) => {
    try {
        const response = await fetch(`${req.protocol}://${req.get('host')}/api/products`);
        const data = await response.json();
        res.json(data.data.products);
    } catch (error) {
        res.status(500).json({ success: false, errors: "Failed to fetch products" });
    }
});

app.get('/newcollections', async (req, res) => {
    try {
        const response = await fetch(`${req.protocol}://${req.get('host')}/api/products/new-collections`);
        const data = await response.json();
        res.json(data.data.products);
    } catch (error) {
        res.status(500).json({ success: false, errors: "Failed to fetch new collections" });
    }
});

app.get('/popularinwomen', async (req, res) => {
    try {
        const response = await fetch(`${req.protocol}://${req.get('host')}/api/products/popular?category=women`);
        const data = await response.json();
        res.json(data.data.products);
    } catch (error) {
        res.status(500).json({ success: false, errors: "Failed to fetch popular products" });
    }
});

// Legacy auth routes
app.post('/signup', async (req, res) => {
    try {
        const response = await fetch(`${req.protocol}://${req.get('host')}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body)
        });
        const data = await response.json();
        
        if (data.success) {
            // Return token for frontend
            res.json({ 
                success: true, 
                message: "User created successfully",
                token: data.data.token,
                user: data.data.user
            });
        } else {
            res.status(400).json({ success: false, errors: data.message });
        }
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ success: false, errors: "Internal server error" });
    }
});

app.post('/login', async (req, res) => {
    try {
        const response = await fetch(`${req.protocol}://${req.get('host')}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body)
        });
        const data = await response.json();
        
        if (data.success) {
            // Return token for frontend
            res.json({ 
                success: true,
                token: data.data.token,
                user: { 
                    id: data.data.user._id, 
                    name: data.data.user.name, 
                    email: data.data.user.email 
                } 
            });
        } else {
            res.status(400).json({ success: false, errors: data.message });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, errors: "Internal server error" });
    }
});

// Handle 404 errors
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...');
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log(`
🚀 Server is running successfully!
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV || 'development'}
🔗 API Base URL: http://localhost:${PORT}/api
📚 Health Check: http://localhost:${PORT}/
⏰ Started at: ${new Date().toLocaleString()}
    `);
});
# 🛒 E-commerce Backend API

A complete, production-ready e-commerce backend built with Node.js, Express.js, and MongoDB.

## 🚀 Features

### 🔐 Authentication & Authorization
- User registration and login
- JWT-based authentication
- Password hashing with bcrypt
- Password reset functionality
- Role-based access control (User/Admin)
- Account deactivation

### 🛍️ Product Management
- CRUD operations for products
- Product search and filtering
- Category-based product listing
- Product reviews and ratings
- New collections and popular products
- Related products suggestions
- Image upload support

### 🛒 Shopping Cart
- Add/remove items from cart
- Update item quantities
- Cart synchronization
- Persistent cart data
- Cart item count

### 📦 Order Management
- Order creation and tracking
- Order status updates
- Order history
- Order cancellation
- Email notifications

### 🔧 Additional Features
- Input validation and sanitization
- Error handling and logging
- Rate limiting
- CORS configuration
- File upload (Cloudinary integration)
- Email service (Nodemailer)
- API documentation
- Health check endpoints

## 📁 Project Structure

```
backend/
├── src/
│   ├── controllers/          # Route controllers
│   │   ├── authController.js
│   │   ├── productController.js
│   │   └── cartController.js
│   ├── models/              # Database models
│   │   ├── User.js
│   │   ├── Product.js
│   │   └── Order.js
│   ├── routes/              # API routes
│   │   ├── authRoutes.js
│   │   ├── productRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   └── index.js
│   ├── middlewares/         # Custom middlewares
│   │   ├── auth.js
│   │   ├── validation.js
│   │   └── errorHandler.js
│   ├── utils/               # Utility functions
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── emailService.js
│   │   └── fileUpload.js
│   └── db/                  # Database configuration
│       └── connectDB.js
├── .env                     # Environment variables
├── .gitignore              # Git ignore file
├── package.json            # Dependencies and scripts
├── populateDB.js           # Database seeding script
└── index.js                # Main server file
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud)
- npm or yarn

### 1. Clone the repository
```bash
git clone <repository-url>
cd backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Configuration
Copy the `.env` file and update the values:

```env
# Database Configuration
MONGODB_URI=mongodb://localhost:27017/ecommerce

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Server Configuration
NODE_ENV=development
PORT=4000

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USERNAME=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
FROM_NAME=SHOPPER
FROM_EMAIL=noreply@shopper.com

# Frontend URL
FRONTEND_URL=http://localhost:3000

# Cloudinary Configuration (optional)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

### 4. Start the server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

### 5. Seed the database (optional)
```bash
npm run seed
```

## 📚 API Documentation

### Base URL
```
http://localhost:4000/api
```

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Product Endpoints

#### Get All Products
```http
GET /api/products?page=1&limit=20&category=women&sort=price_low
```

#### Get Single Product
```http
GET /api/products/:productId
```

#### Search Products
```http
GET /api/products/search?q=shirt&category=men&minPrice=10&maxPrice=100
```

#### Get New Collections
```http
GET /api/products/new-collections?limit=8
```

#### Get Popular Products
```http
GET /api/products/popular?category=women&limit=4
```

### Cart Endpoints

#### Get Cart
```http
GET /api/cart
Authorization: Bearer <token>
```

#### Add to Cart
```http
POST /api/cart/add
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": 1,
  "quantity": 2
}
```

#### Update Cart Item
```http
PUT /api/cart/update
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": 1,
  "quantity": 3
}
```

#### Remove from Cart
```http
POST /api/cart/remove
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": 1
}
```

### Order Endpoints

#### Create Order
```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    {
      "productId": 1,
      "quantity": 2,
      "size": "M"
    }
  ],
  "shippingAddress": {
    "fullName": "John Doe",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  },
  "paymentMethod": "credit_card"
}
```

#### Get User Orders
```http
GET /api/orders?page=1&limit=10&status=pending
Authorization: Bearer <token>
```

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: Bcrypt with salt rounds
- **Rate Limiting**: Prevents brute force attacks
- **Input Validation**: Comprehensive validation using express-validator
- **CORS Configuration**: Proper cross-origin resource sharing
- **Helmet**: Security headers
- **Environment Variables**: Sensitive data protection

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📝 API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ]
}
```

## 🚀 Deployment

### Environment Variables for Production
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/ecommerce
JWT_SECRET=your-production-secret-key
FRONTEND_URL=https://your-frontend-domain.com
```

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 4000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support, email support@shopper.com or create an issue in the repository.

---

**Happy Coding! 🚀**
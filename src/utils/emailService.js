import nodemailer from 'nodemailer';

// Create email transporter
const createTransporter = () => {
    return nodemailer.createTransporter({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: process.env.EMAIL_PORT || 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USERNAME,
            pass: process.env.EMAIL_PASSWORD
        }
    });
};

// Send welcome email
export const sendWelcomeEmail = async (userEmail, userName) => {
    const transporter = createTransporter();
    
    const mailOptions = {
        from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
        to: userEmail,
        subject: 'Welcome to Our E-commerce Store! 🎉',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #ff4141; text-align: center;">Welcome to SHOPPER!</h1>
                <p>Hi ${userName},</p>
                <p>Thank you for joining our e-commerce platform! We're excited to have you as part of our community.</p>
                <p>Here's what you can do now:</p>
                <ul>
                    <li>Browse our latest collections</li>
                    <li>Add items to your cart</li>
                    <li>Enjoy secure checkout</li>
                    <li>Track your orders</li>
                </ul>
                <p>If you have any questions, feel free to contact our support team.</p>
                <p>Happy shopping!</p>
                <p>Best regards,<br>The SHOPPER Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Welcome email sent successfully');
    } catch (error) {
        console.error('Error sending welcome email:', error);
    }
};

// Send order confirmation email
export const sendOrderConfirmationEmail = async (userEmail, userName, order) => {
    const transporter = createTransporter();
    
    const itemsHtml = order.items.map(item => `
        <tr>
            <td>${item.name}</td>
            <td>${item.quantity}</td>
            <td>$${item.price}</td>
            <td>$${(item.price * item.quantity).toFixed(2)}</td>
        </tr>
    `).join('');

    const mailOptions = {
        from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
        to: userEmail,
        subject: `Order Confirmation - ${order.orderNumber}`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #ff4141; text-align: center;">Order Confirmed! 📦</h1>
                <p>Hi ${userName},</p>
                <p>Thank you for your order! We've received your order and it's being processed.</p>
                
                <h2>Order Details:</h2>
                <p><strong>Order Number:</strong> ${order.orderNumber}</p>
                <p><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString()}</p>
                
                <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                    <thead>
                        <tr style="background-color: #f8f9fa;">
                            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Item</th>
                            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Qty</th>
                            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Price</th>
                            <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                
                <div style="text-align: right; margin-top: 20px;">
                    <p><strong>Subtotal: $${order.subtotal.toFixed(2)}</strong></p>
                    <p><strong>Shipping: $${order.shippingCost.toFixed(2)}</strong></p>
                    <p><strong>Tax: $${order.tax.toFixed(2)}</strong></p>
                    ${order.discount > 0 ? `<p><strong>Discount: -$${order.discount.toFixed(2)}</strong></p>` : ''}
                    <h3 style="color: #ff4141;">Total: $${order.total.toFixed(2)}</h3>
                </div>
                
                <h3>Shipping Address:</h3>
                <p>
                    ${order.shippingAddress.fullName}<br>
                    ${order.shippingAddress.address}<br>
                    ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}<br>
                    ${order.shippingAddress.country}
                </p>
                
                <p>We'll send you another email when your order ships.</p>
                <p>Thank you for shopping with us!</p>
                <p>Best regards,<br>The SHOPPER Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Order confirmation email sent successfully');
    } catch (error) {
        console.error('Error sending order confirmation email:', error);
    }
};

// Send password reset email
export const sendPasswordResetEmail = async (userEmail, resetUrl) => {
    const transporter = createTransporter();
    
    const mailOptions = {
        from: `${process.env.FROM_NAME} <${process.env.FROM_EMAIL}>`,
        to: userEmail,
        subject: 'Password Reset Request',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #ff4141; text-align: center;">Password Reset Request</h1>
                <p>You have requested a password reset for your SHOPPER account.</p>
                <p>Please click the button below to reset your password:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" 
                       style="background-color: #ff4141; color: white; padding: 12px 24px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Reset Password
                    </a>
                </div>
                <p>If the button doesn't work, copy and paste this link into your browser:</p>
                <p style="word-break: break-all;">${resetUrl}</p>
                <p><strong>This link will expire in 10 minutes.</strong></p>
                <p>If you did not request this password reset, please ignore this email.</p>
                <p>Best regards,<br>The SHOPPER Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log('Password reset email sent successfully');
    } catch (error) {
        console.error('Error sending password reset email:', error);
        throw error;
    }
};
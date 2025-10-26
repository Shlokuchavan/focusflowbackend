// backend/middleware/auth.js
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const auth = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        console.log('🔐 Auth Debug:');
        console.log(' - Token present:', !!token);
        console.log(' - Token length:', token?.length);
        console.log(' - JWT_SECRET length:', process.env.JWT_SECRET?.length);

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log(' - Decoded token:', decoded);

        // FIX: Use userId instead of id (matches your auth routes)
        const userId = decoded.userId; // This matches your JWT token structure
        console.log(' - Looking for user with ID:', userId);

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token: no user ID found'
            });
        }

        const user = await User.findById(userId).select('-password');
        console.log(' - User found:', !!user);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('🔐 Auth Error:', error.message);
        res.status(401).json({
            success: false,
            message: 'Token is not valid: ' + error.message
        });
    }
};

export default auth;
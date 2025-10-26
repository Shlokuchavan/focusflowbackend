// backend/routes/auth.js
import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const router = express.Router();

// Generate JWT Token
const signToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
};

// Register route with detailed logging
router.post('/register', async (req, res) => {
    try {
        console.log('🔐 REGISTER REQUEST RECEIVED');
        console.log('📧 Request body:', req.body);

        const { username, email, password } = req.body;

        // Validate required fields
        if (!username || !email || !password) {
            console.log('❌ Missing required fields');
            return res.status(400).json({
                success: false,
                message: 'Please provide username, email, and password'
            });
        }

        console.log('🔍 Checking for existing user...');
        // Check if user exists
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            console.log('❌ User already exists');
            return res.status(400).json({
                success: false,
                message: 'User with this email or username already exists'
            });
        }

        console.log('👤 Creating new user in database...');
        // Create new user with ALL required fields
        const newUser = await User.create({
            username,
            email,
            password,
            profile: {
                avatar: 'default_avatar',
                theme: 'pastel',
                timezone: 'UTC'
            },
            stats: {
                streak: 0,
                totalTasks: 0,
                completedTasks: 0,
                level: 1,
                experience: 0,
                coins: 100
            },
            garden: {
                currentScene: 'meadow',
                unlockedScenes: ['meadow'],
                plants: [],
                decorations: [],
                weather: 'sunny'
            },
            inventory: {
                seeds: [
                    { type: 'daisy', count: 5 },
                    { type: 'clover', count: 5 }
                ],
                coins: 100
            },
            preferences: {
                dailyGoal: 5,
                notifications: true,
                weatherEffects: true
            }
        });

        console.log('✅ User created successfully:', newUser.email);

        // Generate token
        const token = signToken(newUser._id);

        // Remove password from output
        const userResponse = newUser.toObject();
        delete userResponse.password;

        console.log('🎉 Registration completed successfully');

        res.status(201).json({
            success: true,
            message: 'User created successfully!',
            token,
            user: userResponse
        });

    } catch (error) {
        console.error('💥 REGISTRATION ERROR:');
        console.error('💥 Error name:', error.name);
        console.error('💥 Error message:', error.message);
        console.error('💥 Error stack:', error.stack);

        res.status(500).json({
            success: false,
            message: 'Error creating user',
            error: error.message
        });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if email and password exist
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        // Find user and include password
        const user = await User.findOne({ email }).select('+password');

        if (!user || !(await user.correctPassword(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: 'Incorrect email or password'
            });
        }

        // Generate token
        const token = signToken(user._id);

        // Remove password from output
        user.password = undefined;

        res.status(200).json({
            success: true,
            message: 'Login successful!',
            token,
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error during login',
            error: error.message
        });
    }
});

// Protect Middleware
const protect = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Please log in to access this route'
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find user
        const currentUser = await User.findById(decoded.userId);
        if (!currentUser) {
            return res.status(401).json({
                success: false,
                message: 'User no longer exists'
            });
        }

        req.user = currentUser;
        next();

    } catch (error) {
        res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
};

// Make sure to export both the router and protect middleware
export { protect };
export default router;
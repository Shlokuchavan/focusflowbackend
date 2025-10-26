// backend/server.js
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Routes - import all using ES modules
import authRoutes from './routes/auth.js';
import taskRoutes from './routes/tasks.js';
import gardenRoutes from './routes/garden.js';
import userRoutes from './routes/users.js';
import analyticsRoutes from './routes/analytics.js'; // Add this import

dotenv.config();

const app = express();

// Remove this line: const analyticsRoutes = require('./routes/analytics');

// CORS Configuration - Allow Vite development server
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Security Middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body Parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// MongoDB Atlas Connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('✅ MongoDB Atlas connected successfully');
        console.log('📊 Database: focusflow');
    })
    .catch(err => {
        console.log('❌ MongoDB connection error:', err.message);
        console.log('💡 Make sure your MONGODB_URI in .env is correct');
        console.log('🔗 Check your MongoDB Atlas network access and credentials');
    });

// Debug middleware to log all requests
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url} - Origin: ${req.headers.origin}`);
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/garden', gardenRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes); // Use the imported analyticsRoutes

// Health Check
// Add this to backend/server.js before your other routes
app.get('/api/debug/jwt', (req, res) => {
    res.json({
        jwtSecretLength: process.env.JWT_SECRET?.length,
        jwtSecretExists: !!process.env.JWT_SECRET,
        nodeEnv: process.env.NODE_ENV
    });
});
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'FocusFlow API is running!',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        timestamp: new Date().toISOString()
    });
});

// Test route with DB check
app.get('/api/test', async (req, res) => {
    try {
        const dbStatus = mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected';
        res.status(200).json({
            success: true,
            message: 'Backend test route is working!',
            database: dbStatus,
            routes: ['/api/auth', '/api/tasks', '/api/garden', '/api/users', '/api/analytics']
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error',
            error: error.message
        });
    }
});

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error('Server Error:', err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!',
        error: process.env.NODE_ENV === 'development' ? err.message : {}
    });
});

// 404 Handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: `API route not found: ${req.originalUrl}`,
        availableRoutes: [
            'GET /api/health',
            'GET /api/test',
            'POST /api/auth/register',
            'POST /api/auth/login',
            'GET /api/users/me',
            'GET /api/tasks',
            'POST /api/tasks',
            'PATCH /api/tasks/:id/complete',
            'GET /api/garden',
            'GET /api/analytics'
        ]
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🌸 FocusFlow backend running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🔗 Test route: http://localhost:${PORT}/api/test`);
    console.log(`🎯 Allowed origins: http://localhost:3000, http://localhost:5173`);
    // Debug route registration
    console.log('🔄 Registering routes...');
    console.log('✅ Auth routes: /api/auth');
    console.log('✅ Task routes: /api/tasks');
    console.log('✅ Garden routes: /api/garden');
    console.log('✅ User routes: /api/users');
    console.log('✅ Analytics routes: /api/analytics');
});
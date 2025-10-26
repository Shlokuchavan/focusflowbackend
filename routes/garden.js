import express from 'express';
import User from '../models/User.js';
import { protect } from './auth.js';

const router = express.Router();

router.use(protect);

// Get garden data
router.get('/', async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('garden stats inventory');

        // Update weather based on time
        const currentHour = new Date().getHours();
        let weather = 'sunny';

        if (currentHour >= 18 || currentHour < 6) {
            weather = 'night';
        } else if (currentHour >= 6 && currentHour < 12) {
            weather = 'sunny';
        } else {
            weather = 'cloudy';
        }

        user.garden.weather = weather;
        await user.save();

        res.status(200).json({
            success: true,
            garden: user.garden,
            stats: user.stats,
            inventory: user.inventory
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching garden data',
            error: error.message
        });
    }
});

// ADD THIS: Plant a new flower endpoint
router.post('/plant', async (req, res) => {
    try {
        const { flowerType, position } = req.body;

        console.log('🌱 Planting flower:', { flowerType, position, userId: req.user._id });

        const user = await User.findById(req.user._id);

        // Create new plant object
        const newPlant = {
            type: flowerType,
            position: position || { x: Math.random() * 300, y: Math.random() * 200 },
            growth: 0,
            plantedAt: new Date(),
            stage: 'seed'
        };

        // Add plant to garden
        user.garden.plants.push(newPlant);

        // Update stats
        user.stats.totalTasks = (user.stats.totalTasks || 0) + 1;
        user.stats.completedTasks = (user.stats.completedTasks || 0) + 1;

        await user.save();

        console.log('✅ Flower planted successfully:', newPlant);

        res.status(200).json({
            success: true,
            message: 'Flower planted successfully!',
            plant: newPlant,
            garden: user.garden
        });

    } catch (error) {
        console.error('❌ Error planting flower:', error);
        res.status(500).json({
            success: false,
            message: 'Error planting flower',
            error: error.message
        });
    }
});

// Change scene
router.patch('/scene', async (req, res) => {
    try {
        const { scene } = req.body;
        const user = await User.findById(req.user._id);

        if (!user.garden.unlockedScenes.includes(scene)) {
            return res.status(400).json({
                success: false,
                message: 'Scene not unlocked yet'
            });
        }

        user.garden.currentScene = scene;
        await user.save();

        res.status(200).json({
            success: true,
            message: `Scene changed to ${scene}`,
            garden: user.garden
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error changing scene',
            error: error.message
        });
    }
});

// Rearrange plants
router.patch('/arrange', async (req, res) => {
    try {
        const { plants } = req.body;
        const user = await User.findById(req.user._id);

        user.garden.plants = plants;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Garden arranged successfully',
            garden: user.garden
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error arranging garden',
            error: error.message
        });
    }
});

export default router;
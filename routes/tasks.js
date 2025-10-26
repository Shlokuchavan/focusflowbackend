import express from 'express';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { protect } from './auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Get all tasks for user
router.get('/', async (req, res) => {
    try {
        const tasks = await Task.find({ user: req.user._id })
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: tasks.length,
            tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching tasks',
            error: error.message
        });
    }
});

// Create new task
router.post('/', async (req, res) => {
    try {
        console.log('📝 Creating new task for user:', req.user._id);
        console.log('📦 Task data:', req.body);

        const taskData = {
            ...req.body,
            user: req.user._id
        };

        const task = await Task.create(taskData);

        console.log('✅ Task created successfully:', task._id);

        res.status(201).json({
            success: true,
            message: 'Task created successfully!',
            task
        });
    } catch (error) {
        console.error('❌ Error creating task:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating task',
            error: error.message
        });
    }
});

// Complete task
router.patch('/:id/complete', async (req, res) => {
    try {
        const task = await Task.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        if (task.completed) {
            return res.status(400).json({
                success: false,
                message: 'Task already completed'
            });
        }

        // Mark task as completed
        task.completed = true;
        task.completedAt = new Date();
        await task.save();

        // Update user stats and add reward
        const user = await User.findById(req.user._id);

        // Update stats
        user.stats.completedTasks += 1;
        user.stats.totalTasks += 1;
        user.stats.streak += 1;
        user.stats.experience += task.reward.experience;

        // Add coins
        user.stats.coins += task.reward.coins;

        // Add plant to garden
        user.garden.plants.push({
            type: 'flower',
            species: task.reward.plantType,
            position: {
                x: Math.random() * 80 + 10, // Random position
                y: Math.random() * 80 + 10
            },
            plantedAt: new Date(),
            fromTask: task._id
        });

        // Check for level up
        const expNeeded = user.stats.level * 100;
        if (user.stats.experience >= expNeeded) {
            user.stats.level += 1;
            user.stats.experience = 0;
            user.stats.coins += 50; // Level up bonus
        }

        // Check for scene unlocks based on level
        if (user.stats.level >= 3 && !user.garden.unlockedScenes.includes('forest')) {
            user.garden.unlockedScenes.push('forest');
        }
        if (user.stats.level >= 5 && !user.garden.unlockedScenes.includes('beach')) {
            user.garden.unlockedScenes.push('beach');
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Task completed! Garden updated',
            task,
            rewards: {
                coins: task.reward.coins,
                experience: task.reward.experience,
                plant: task.reward.plantType
            },
            user: {
                level: user.stats.level,
                streak: user.stats.streak,
                coins: user.stats.coins
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error completing task',
            error: error.message
        });
    }
});

// Update task
router.put('/:id', async (req, res) => {
    try {
        const task = await Task.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            req.body,
            { new: true, runValidators: true }
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Task updated successfully',
            task
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating task',
            error: error.message
        });
    }
});

// Delete task
router.delete('/:id', async (req, res) => {
    try {
        const task = await Task.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Task deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting task',
            error: error.message
        });
    }
});

export default router;
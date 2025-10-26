// backend/routes/analytics.js
import express from 'express';
import Task from '../models/Task.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Get analytics data for user
router.get('/', auth, async (req, res) => {
    try {
        console.log('📊 Analytics request for user:', req.user.id);

        const userId = req.user.id;

        // Get all tasks for the user
        const tasks = await Task.find({ user: userId });
        console.log(`📊 Found ${tasks.length} tasks for user ${userId}`);

        if (tasks.length === 0) {
            console.log('📊 No tasks found, returning empty state');
            return res.json({
                success: true,
                data: {
                    weeklyProgress: [],
                    taskCategories: [],
                    difficultyDistribution: [],
                    overview: {
                        completionRate: 0,
                        avgFocusTime: '0h',
                        currentStreak: 0,
                        productivityGrade: 'N/A',
                        totalTasks: 0,
                        completedTasks: 0
                    },
                    lastUpdated: new Date()
                }
            });
        }

        // Calculate analytics data
        const weeklyProgress = calculateWeeklyProgress(tasks);
        const taskCategories = calculateTaskCategories(tasks);
        const difficultyDistribution = calculateDifficultyDistribution(tasks);
        const overview = calculateOverviewStats(tasks);

        console.log('📊 Analytics calculated successfully');

        res.json({
            success: true,
            data: {  // Wrap the data in a "data" object
                weeklyProgress,
                taskCategories,
                difficultyDistribution,
                overview,
                lastUpdated: new Date()
            }
        });

    } catch (error) {
        console.error('❌ Analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while fetching analytics'
        });
    }
});

// Helper functions (keep the same)
function calculateWeeklyProgress(tasks) {
    const weeks = [];
    const now = new Date();

    for (let i = 3; i >= 0; i--) {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - (i * 7));
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        const weekTasks = tasks.filter(task => {
            const taskDate = new Date(task.createdAt);
            return taskDate >= weekStart && taskDate <= weekEnd;
        });

        const completedTasks = weekTasks.filter(task => task.status === 'completed');

        weeks.push({
            week: `Week ${4 - i}`,
            totalTasks: weekTasks.length,
            completedTasks: completedTasks.length,
            completionRate: weekTasks.length > 0 ?
                Math.round((completedTasks.length / weekTasks.length) * 100) : 0
        });
    }

    return weeks;
}

function calculateTaskCategories(tasks) {
    const categories = {};

    tasks.forEach(task => {
        categories[task.category] = (categories[task.category] || 0) + 1;
    });

    return Object.entries(categories).map(([category, count], index) => ({
        category,
        count,
        index
    }));
}

function calculateDifficultyDistribution(tasks) {
    const difficulties = {
        'Easy': 0,
        'Medium': 0,
        'Hard': 0
    };

    tasks.forEach(task => {
        if (difficulties.hasOwnProperty(task.difficulty)) {
            difficulties[task.difficulty]++;
        }
    });

    return Object.entries(difficulties).map(([difficulty, count], index) => ({
        difficulty,
        count,
        index
    }));
}

function calculateOverviewStats(tasks) {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.status === 'completed').length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const totalFocusTime = tasks.reduce((sum, task) => sum + (task.estimatedTime || 0), 0);
    const avgFocusTime = totalTasks > 0 ? (totalFocusTime / totalTasks / 60).toFixed(1) + 'h' : '0h';

    const currentStreak = calculateCurrentStreak(tasks);
    const productivityGrade = calculateProductivityGrade(completionRate, currentStreak);

    return {
        completionRate,
        avgFocusTime,
        currentStreak,
        productivityGrade,
        totalTasks,
        completedTasks
    };
}

function calculateCurrentStreak(tasks) {
    const completedTasks = tasks.filter(task => task.status === 'completed');
    return completedTasks.length > 0 ? Math.min(completedTasks.length, 30) : 0;
}

function calculateProductivityGrade(completionRate, streak) {
    const score = (completionRate * 0.7) + (streak * 0.3);

    if (score >= 90) return 'A+';
    if (score >= 85) return 'A';
    if (score >= 80) return 'A-';
    if (score >= 75) return 'B+';
    if (score >= 70) return 'B';
    if (score >= 65) return 'B-';
    if (score >= 60) return 'C+';
    if (score >= 50) return 'C';
    return 'D';
}

export default router;
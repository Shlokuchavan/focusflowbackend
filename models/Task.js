import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        enum: ['work', 'personal', 'health', 'learning', 'other'],
        default: 'personal'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
        default: 'medium'
    },
    dueDate: Date,
    completed: {
        type: Boolean,
        default: false
    },
    completedAt: Date,
    estimatedTime: Number, // in minutes
    tags: [String],
    reward: {
        coins: { type: Number, default: 0 },
        experience: { type: Number, default: 0 },
        plantType: String
    }
}, {
    timestamps: true
});

// Auto-calculate reward based on difficulty
taskSchema.pre('save', function (next) {
    if (this.isModified('difficulty') || this.isNew) {
        const rewardMap = {
            easy: { coins: 10, experience: 5 },
            medium: { coins: 25, experience: 15 },
            hard: { coins: 50, experience: 30 }
        };

        const reward = rewardMap[this.difficulty];
        this.reward = {
            coins: reward.coins,
            experience: reward.experience,
            plantType: this.getPlantType()
        };
    }
    next();
});

// Get plant type based on category and difficulty
taskSchema.methods.getPlantType = function () {
    const plantMap = {
        work: { easy: 'daisy', medium: 'sunflower', hard: 'oak' },
        personal: { easy: 'clover', medium: 'lavender', hard: 'cherry' },
        health: { easy: 'mint', medium: 'basil', hard: 'pine' },
        learning: { easy: 'fern', medium: 'orchid', hard: 'redwood' },
        other: { easy: 'pansy', medium: 'rose', hard: 'maple' }
    };

    return plantMap[this.category]?.[this.difficulty] || 'daisy';
};

const Task = mongoose.model('Task', taskSchema);
export default Task;
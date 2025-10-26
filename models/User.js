import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        minlength: 3,
        maxlength: 30
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    profile: {
        avatar: { type: String, default: 'default_avatar' },
        theme: { type: String, default: 'pastel' },
        timezone: { type: String, default: 'UTC' }
    },
    stats: {
        streak: { type: Number, default: 0 },
        totalTasks: { type: Number, default: 0 },
        completedTasks: { type: Number, default: 0 },
        level: { type: Number, default: 1 },
        experience: { type: Number, default: 0 },
        coins: { type: Number, default: 100 }
    },
    garden: {
        currentScene: { type: String, default: 'meadow' },
        unlockedScenes: [{ type: String, default: ['meadow'] }],
        plants: { type: Array, default: [] },
        decorations: { type: Array, default: [] },
        weather: { type: String, default: 'sunny' }
    },
    inventory: {
        seeds: { type: Array, default: [] },
        coins: { type: Number, default: 100 }
    },
    preferences: {
        dailyGoal: { type: Number, default: 5 },
        notifications: { type: Boolean, default: true },
        weatherEffects: { type: Boolean, default: true }
    }
}, {
    timestamps: true
});

// Password hashing middleware
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Password comparison method
userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
    return await bcrypt.compare(candidatePassword, userPassword);
};

const User = mongoose.model('User', userSchema);
export default User;
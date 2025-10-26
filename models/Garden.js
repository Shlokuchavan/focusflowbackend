import mongoose from 'mongoose';

const gardenSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    scenes: [{
        name: String,
        unlocked: { type: Boolean, default: false },
        unlockedAt: Date,
        background: String,
        music: String
    }],
    weather: {
        type: String,
        enum: ['sunny', 'rainy', 'cloudy', 'snowy', 'night'],
        default: 'sunny'
    },
    season: {
        type: String,
        enum: ['spring', 'summer', 'autumn', 'winter'],
        default: 'spring'
    },
    lastUpdated: Date
});

const Garden = mongoose.model('Garden', gardenSchema);

export default Garden;
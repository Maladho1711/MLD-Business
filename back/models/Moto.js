import mongoose from 'mongoose';

const motoSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  dailyRate: {
    type: Number,
    required: true,
    default: 0
  },
  daysPerWeek: {
    type: Number,
    required: true,
    default: 6
  },
  investment: {
    type: Number,
    required: true,
    default: 0
  },
  driverName: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    default: "Non spécifié",
    trim: true
  },
  type: {
    type: String,
    enum: ["deux_pneus", "tricycle"],
    default: "deux_pneus"
  },
  purchaseDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ["Active", "Inactive"],
    default: "Active"
  },
  weeklyRevenueHistory: {
    type: [Number],
    default: []
  },
  weeklyRevenueDates: {
    type: [Date],
    default: []
  },
  weeklyPanneHistory: {
    type: [String],
    default: []
  },
  weeklyPanneCostHistory: {
    type: [Number],
    default: []
  },
  weeklyPanneDates: {
    type: [Date],
    default: []
  },
  hidden: {
    type: Boolean,
    default: false
  },
  totalWorkedAmount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const Moto = mongoose.model('Moto', motoSchema);

export default Moto;


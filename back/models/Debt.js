import mongoose from 'mongoose';

const debtSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  amount: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  creditorName: {
    type: String,
    trim: true
  },
  interestRate: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'paid'],
    default: 'active'
  },
  remainingAmount: {
    type: Number
  },
  paidDate: {
    type: Date
  },
  paymentHistory: [{
    amount: {
      type: Number,
      required: true
    },
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['payment', 'increase', 'creation', 'decrease', 'modification'],
      default: 'payment'
    },
    description: {
      type: String,
      trim: true
    }
  }],
  priority: {
    type: String,
    enum: ['low', 'medium', 'urgent'],
    default: 'medium'
  }
}, {
  timestamps: true
});

const Debt = mongoose.model('Debt', debtSchema);

export default Debt;


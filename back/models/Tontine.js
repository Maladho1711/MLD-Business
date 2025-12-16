import mongoose from 'mongoose';

const tontineParticipantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  contribution: {
    type: Number,
    required: true
  },
  totalContributed: {
    type: Number,
    default: 0
  },
  nextPaymentDue: {
    type: Date
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  }
}, {
  timestamps: true
});

const tontineSchema = new mongoose.Schema({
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
  // Nouveaux champs simplifiés
  monthlyAmount: {
    type: Number,
    required: true,
    min: 0
  },
  amountToTake: {
    type: Number,
    default: 0
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  myTurnDate: {
    type: Date
  },
  hasTaken: {
    type: Boolean,
    default: false
  },
  monthlyDepositHistory: {
    type: [Number],
    default: []
  },
  monthlyDepositDates: {
    type: [Date],
    default: []
  },
  totalDeposited: {
    type: Number,
    default: 0
  },
  monthsPaid: {
    type: Number,
    default: 0
  },
  monthlyPaymentDay: {
    type: Number,
    min: 1,
    max: 31,
    default: null // Jour du mois pour le paiement mensuel (1-31)
  },
  // Anciens champs pour compatibilité (optionnels - non requis)
  // cycleAmount et frequency supprimés car non utilisés
  participants: {
    type: [tontineParticipantSchema],
    default: []
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'pending'],
    default: 'active'
  },
  currentCycle: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

const Tontine = mongoose.model('Tontine', tontineSchema);

export default Tontine;


const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const _ = require('lodash')
const mongoConnections = require('../connections/mongo')

var MemberSchema = new mongoose.Schema({
  email: { type: String },
  password: { type: String },
  phone: { type: String },
  name: { type: String },
  address: { type: String },
  birthday: {
    day: { type: Number },
    month: { type: Number },
    year: { type: Number }
  },
  status: { type: Number, default: 0 },
  expireTime: {
    type: 'Number',
    default: 0
  },
  blockUtil: {
    type: 'Number',
    default: 0
  },
  memberToken: { type: String },
  granted: Boolean,
  createdAt: { type: Number, default: Date.now },
  location: { type: mongoose.Schema.Types.Mixed },
  updatedAt: { type: Number, default: Date.now }
}, { id: false, versionKey: 'v' })

module.exports = mongoConnections('master').model('Member', MemberSchema);

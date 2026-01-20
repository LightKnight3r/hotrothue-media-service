const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const _ = require('lodash')
const mongoConnections = require('../connections/mongo')
const UserSchema = require('./user')
var MediaFile = new mongoose.Schema({
  name: {
    type: String
  },
  nameAlias: {
    type: String
  },
  folder: {
    type: Schema.Types.ObjectId,
    ref: 'MediaFolder'
  },
  type: {
    type: String
  },
  size: {
    type: Number
  },
  width: {
    type: Number
  },
  height: {
    type: Number
  },
  url: {
    type: String
  },
  status: {
    type: Number,
    default: 1
  },
  uploader: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedAt: {
    type: Number, default: Date.now
  },
  createdAt: { type: Number, default: Date.now }
}, { id: false, versionKey: false })

module.exports = mongoConnections('master').model('MediaFile', MediaFile);

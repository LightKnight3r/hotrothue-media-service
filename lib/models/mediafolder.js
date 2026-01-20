const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const _ = require('lodash')
const mongoConnections = require('../connections/mongo')

var MediaFolder = new mongoose.Schema({
  name: {
    type: String
  },
  nameAlias: {
    type: String
  },
  uploader: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  createdAt: { type: Number, default: Date.now }
}, { id: false, versionKey: false })

module.exports = mongoConnections('master').model('MediaFolder', MediaFolder);

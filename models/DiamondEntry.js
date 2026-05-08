const mongoose = require('mongoose');

const DiamondEntrySchema = new mongoose.Schema({
  date1: { type: String, required: true },
  seriesNo: { type: String, required: true },
  pNo: { type: String, required: true },
  shape: { type: String, required: true },
  kWeight: { type: String, required: true },
  date2: { type: String },
  jWeight: { type: String },
  purity: { type: String },
  price: { type: String },
  total: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('DiamondEntry', DiamondEntrySchema);

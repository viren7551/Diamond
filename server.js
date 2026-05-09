require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Cloud MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://viren7551:viren123@cluster0.jwsfu3r.mongodb.net/diamond_ledger?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB connection error:', err));

const DEFAULT_COLUMNS = [
  { id: 'col_1', key: 'date1', label: 'તારીખ', isDateGroup: true },
  { id: 'col_2', key: 'seriesNo', label: 'સીરીઝ નંબર' },
  { id: 'col_3', key: 'pNo', label: 'P NO' },
  { id: 'col_4', key: 'shape', label: 'શેપ' },
  { id: 'col_5', key: 'kWeight', label: 'કા વજન' },
  { id: 'col_6', key: 'date2', label: 'જ તારીખ' },
  { id: 'col_7', key: 'jWeight', label: 'જ વજન' },
  { id: 'col_8', key: 'purity', label: 'પેરેટીજ' },
  { id: 'col_9', key: 'price', label: 'ભાવ' },
  { id: 'col_10', key: 'total', label: 'ટોટલ' }
];

// Define Column Schema with flexible fields to support customizable column manager
const ColumnSchema = new mongoose.Schema({
  id: { type: String, required: true },
  key: { type: String, required: true },
  label: { type: String, required: true },
  isDateGroup: { type: Boolean, default: false }
}, { strict: false, timestamps: true });

const Column = mongoose.model('Column', ColumnSchema);

// Define flexible DiamondEntry Schema to allow dynamic columns/inputs dynamically
const DiamondEntrySchema = new mongoose.Schema({}, { strict: false, timestamps: true });
const DiamondEntry = mongoose.model('DiamondEntry', DiamondEntrySchema);

// Self-bootstrap columns if database collection is empty
const bootstrapColumns = async () => {
  try {
    const count = await Column.countDocuments();
    if (count === 0) {
      await Column.insertMany(DEFAULT_COLUMNS);
      console.log('Bootstrapped default columns in MongoDB successfully!');
    }
  } catch (err) {
    console.error('Error bootstrapping columns:', err);
  }
};
bootstrapColumns();

// --- Column Routes ---
app.get('/api/columns', async (req, res) => {
  try {
    const cols = await Column.find({}).sort({ createdAt: 1 });
    res.json(cols);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/columns', async (req, res) => {
  try {
    const oldCols = await Column.find({});
    const newColsInput = req.body;

    // Detect if any column keys have been updated (due to label renames)
    // and migrate the existing data in DiamondEntry to the new keys!
    for (const newCol of newColsInput) {
      const oldCol = oldCols.find(c => c.id === newCol.id);
      if (oldCol && oldCol.key !== newCol.key) {
        await DiamondEntry.updateMany(
          { [oldCol.key]: { $exists: true } },
          { $rename: { [oldCol.key]: newCol.key } }
        );
      }
    }

    // Overwrite the columns list with the new layout configuration
    await Column.deleteMany({});
    
    // Clean incoming columns from any _id or __v values to prevent MongoDB collision
    const sanitizedCols = newColsInput.map(col => {
      const { _id, __v, ...rest } = col;
      return rest;
    });
    
    const newCols = await Column.insertMany(sanitizedCols);
    res.json(newCols);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// --- Entry Routes ---
app.get('/api/entries', async (req, res) => {
  try {
    const entries = await DiamondEntry.find({});
    res.json(entries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/entries', async (req, res) => {
  try {
    const newEntry = new DiamondEntry(req.body);
    await newEntry.save();
    res.status(201).json(newEntry);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.delete('/api/entries', async (req, res) => {
  try {
    let filter = {};
    if (req.query.ledgerId) {
      filter = { ledgerId: req.query.ledgerId };
    } else if (req.query.companyTitle) {
      filter = { companyTitle: req.query.companyTitle };
    }
    await DiamondEntry.deleteMany(filter);
    res.json({ message: 'Entries deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.delete('/api/entries/:id', async (req, res) => {
  try {
    await DiamondEntry.findByIdAndDelete(req.params.id);
    res.json({ message: 'Entry deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.put('/api/entries/:id', async (req, res) => {
  try {
    const updatedEntry = await DiamondEntry.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedEntry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT} with Cloud MongoDB`));

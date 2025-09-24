const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
app.use(express.json()); 

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

// 3. Koneksi ke Database MongoDB
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Successfully connected to MongoDB.'))
.catch(err => {
  console.error('Connection error', err);
  process.exit(1);
});

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required.'],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  category: {
    type: String,
    trim: true,
  },
  priority: {
    type: String,
    required: [true, 'Priority is required.'],
    enum: {
      values: ['Low', 'Medium', 'High'],
      message: '{VALUE} is not a valid priority. Use Low, Medium, or High.',
    },
  },
  deadline: {
    type: Date,
    required: [true, 'Deadline is required.'],
    validate: {
      validator: function(v) {
        return v > new Date();
      },
      message: 'Deadline must be a future date.',
    },
  },
}, {
  timestamps: true 
});

const Task = mongoose.model('Task', taskSchema);

app.post('/tasks', async (req, res, next) => {
  try {
    const task = new Task(req.body);
    await task.save();
    res.status(201).json(task);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Bad Request: Invalid input data.', details: error.message });
    }
    next(error);
  }
});

app.get('/tasks', async (req, res, next) => {
  try {
    const { category, priority, sort } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (priority) filter.priority = priority;
    
    // if (deadlineRange === 'today') {
    //   const today = new Date();
    //   today.setHours(0, 0, 0, 0);
    //   const tomorrow = new Date(today);
    //   tomorrow.setDate(tomorrow.getDate() + 1);
    //   filter.deadline = { $gte: today, $lt: tomorrow };
    // }

    let query = Task.find(filter);

    if (sort) {
      const sortFields = sort.split(',').join(' ');
      query = query.sort(sortFields);
    } else {
      query = query.sort('-createdAt'); 
    }

    const tasks = await query;
    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
});

app.get('/tasks/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Not Found: Task with this ID does not exist.' });
    }
    res.status(200).json(task);
  } catch (error) {
    next(error);
  }
});

app.put('/tasks/:id', async (req, res, next) => {
  try {
    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedTask) {
      return res.status(404).json({ message: 'Not Found: Task with this ID does not exist.' });
    }
    res.status(200).json(updatedTask);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Bad Request: Invalid input data.', details: error.message });
    }
    next(error);
  }
});

app.delete('/tasks/:id', async (req, res, next) => {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);
    if (!deletedTask) {
      return res.status(404).json({ message: 'Not Found: Task with this ID does not exist.' });
    }
    res.status(200).json({ message: 'Task successfully deleted.' });
  } catch (error) {
    next(error);
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack); 
  res.status(500).json({ message: 'Internal Server Error' });
});


app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
const request = require('supertest');
const app = require('../server'); 

describe('Task Management API', () => {

  let taskId;

  describe('POST /tasks', () => {
    it('should create a new task with valid data and return 201', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 5); 

      const res = await request(app)
        .post('/tasks')
        .send({
          title: 'Test Task Creation',
          priority: 'Medium',
          deadline: futureDate.toISOString(),
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body).toHaveProperty('_id');
      expect(res.body.title).toBe('Test Task Creation');
      taskId = res.body._id; 
    });

    it('should return 400 for a missing required title', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({
          priority: 'Low',
          deadline: '2025-12-01T10:00:00.000Z',
        });
      expect(res.statusCode).toEqual(400);
    });
    
    it('should return 400 for an invalid priority value', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({
          title: 'Invalid Priority',
          priority: 'Urgent', 
          deadline: '2025-12-01T10:00:00.000Z',
        });
      expect(res.statusCode).toEqual(400);
    });

    it('should return 400 for a deadline in the past', async () => {
        const res = await request(app)
          .post('/tasks')
          .send({
            title: 'Past Deadline',
            priority: 'High',
            deadline: '2020-01-01T10:00:00.000Z',
          });
        expect(res.statusCode).toEqual(400);
      });
  });

  describe('GET /tasks', () => {
    it('should retrieve a list of all tasks and return 200', async () => {
      const res = await request(app).get('/tasks');
      expect(res.statusCode).toEqual(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should filter tasks by priority', async () => {
        const res = await request(app).get('/tasks?priority=Medium');
        expect(res.statusCode).toEqual(200);
        res.body.forEach(task => {
          expect(task.priority).toBe('Medium');
        });
    });

    it('should sort tasks by deadline in ascending order', async () => {
        const res = await request(app).get('/tasks?sort=deadline');
        expect(res.statusCode).toEqual(200);

        for (let i = 0; i < res.body.length - 1; i++) {
            const date1 = new Date(res.body[i].deadline);
            const date2 = new Date(res.body[i+1].deadline);
            expect(date1.getTime()).toBeLessThanOrEqual(date2.getTime());
        }
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update an existing task and return 200', async () => {
      const res = await request(app)
        .put(`/tasks/${taskId}`)
        .send({ title: 'Updated Test Task Title', priority: 'High' });

      expect(res.statusCode).toEqual(200);
      expect(res.body.title).toBe('Updated Test Task Title');
      expect(res.body.priority).toBe('High');
    });

    it('should return 404 for updating a non-existent task', async () => {
      const nonExistentId = '60d0fe4f5311236168a109ff'; 
      const res = await request(app)
        .put(`/tasks/${nonExistentId}`)
        .send({ title: 'Should Fail' });
      expect(res.statusCode).toEqual(404);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete an existing task and return 200', async () => {
      const res = await request(app).delete(`/tasks/${taskId}`);
      expect(res.statusCode).toEqual(200);
      expect(res.body.message).toBe('Task successfully deleted.');
    });

    it('should return 404 when trying to delete a non-existent task', async () => {
        const nonExistentId = '60d0fe4f5311236168a109ff';
        const res = await request(app).delete(`/tasks/${nonExistentId}`);
        expect(res.statusCode).toEqual(404);
    });
  });
});
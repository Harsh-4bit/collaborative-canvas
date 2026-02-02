const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const path = require('path');
app.use(express.static(path.join(__dirname, '../client')));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// This is our global state
let drawingHistory = []; 
let users = {};

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    // Assign a random color to the user
    users[socket.id] = { id: socket.id, color: `#${Math.floor(Math.random()*16777215).toString(16)}`, cursor: {x:0, y:0} };

    // 1. Send existing drawing to the new user
    socket.emit('init-canvas', { history: drawingHistory, users });

    // 2. Handle drawing events
    socket.on('draw-step', (data) => {
        drawingHistory.push(data);
        socket.broadcast.emit('draw-step', data);
    });

    // 3. Handle Cursor movement
    socket.on('cursor-move', (pos) => {
        users[socket.id].cursor = pos;
        socket.broadcast.emit('cursor-update', { id: socket.id, pos, color: users[socket.id].color });
    });

    // 4. Global Undo (The "Tricky" Part)
    socket.on('undo', () => {
        drawingHistory.pop(); // Remove last stroke/action
        io.emit('canvas-reset', drawingHistory);
    });

    socket.on('disconnect', () => {
        delete users[socket.id];
        io.emit('user-disconnected', socket.id);
    });
});

server.listen(3000, () => console.log('Server running on port 3000'));
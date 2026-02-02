const canvas = document.getElementById('paintCanvas');
const ctx = canvas.getContext('2d');
const colorPicker = document.getElementById('colorPicker');
const widthPicker = document.getElementById('widthPicker');
const undoBtn = document.getElementById('undoBtn');
const statusText = document.getElementById('status');

// 1. Initialize Socket.io
const socket = io();

// 2. Setup Fullscreen Canvas
function initCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', initCanvas);
initCanvas();

// 3. Drawing Logic
let isDrawing = false;
let lastPos = { x: 0, y: 0 };

function drawLine(data) {
    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(data.x1, data.y1);
    ctx.lineTo(data.x2, data.y2);
    ctx.stroke();
}

// 4. Input Events
canvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    lastPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('mousemove', (e) => {
    // Show others where your mouse is (Bonus feature!)
    socket.emit('cursor-move', { x: e.clientX, y: e.clientY });

    if (!isDrawing) return;

    const currentPos = { x: e.clientX, y: e.clientY };
    const stroke = {
        x1: lastPos.x, y1: lastPos.y,
        x2: currentPos.x, y2: currentPos.y,
        color: colorPicker.value,
        width: widthPicker.value
    };

    drawLine(stroke); // Draw locally for zero lag
    socket.emit('draw-step', stroke); // Send to everyone else
    
    lastPos = currentPos;
});

const brushBtn = document.getElementById('brushBtn');
const eraserBtn = document.getElementById('eraserBtn');
const CANVAS_BG = '#121212'; // Must match your CSS background-color

let currentMode = 'brush'; // Default mode

// Toggle Tool Logic
brushBtn.addEventListener('click', () => {
    currentMode = 'brush';
    brushBtn.classList.add('active');
    eraserBtn.classList.remove('active');
});

eraserBtn.addEventListener('click', () => {
    currentMode = 'eraser';
    eraserBtn.classList.add('active');
    brushBtn.classList.remove('active');
});

// Modify your mousemove listener to handle the eraser color
canvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) return;

    const currentPos = { x: e.clientX, y: e.clientY };
    
    // Logic: If eraser is on, use background color. Otherwise, use picker.
    const activeColor = (currentMode === 'eraser') ? CANVAS_BG : colorPicker.value;

    const stroke = {
        x1: lastPos.x, y1: lastPos.y,
        x2: currentPos.x, y2: currentPos.y,
        color: activeColor,
        width: widthPicker.value
    };

    drawLine(stroke);
    socket.emit('draw-step', stroke);
    
    lastPos = currentPos;
});

canvas.addEventListener('mouseup', () => isDrawing = false);
canvas.addEventListener('mouseleave', () => isDrawing = false);

// 5. Server Communication
socket.on('init-canvas', ({ history, users }) => {
    statusText.innerText = `Online: ${Object.keys(users).length}`;
    history.forEach(step => drawLine(step));
});

socket.on('draw-step', (data) => drawLine(data));

socket.on('canvas-reset', (newHistory) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    newHistory.forEach(step => drawLine(step));
});

undoBtn.addEventListener('click', () => socket.emit('undo'));
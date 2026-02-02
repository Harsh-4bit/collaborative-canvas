const socket = io(); // Connects to the same host that served the page

socket.on('init-canvas', ({ history, users }) => {
    document.getElementById('status').innerText = `Online: ${Object.keys(users).length}`;
    // Draw everything that happened before you joined
    history.forEach(step => window.drawFromServer(step));
});

socket.on('draw-step', (data) => {
    window.drawFromServer(data);
});

socket.on('canvas-reset', (newHistory) => {
    const canvas = document.getElementById('paintCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    newHistory.forEach(step => window.drawFromServer(step));
});

// Helper for canvas.js to call
window.emitDraw = function(data) {
    socket.emit('draw-step', data);
};
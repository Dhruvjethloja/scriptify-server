const WebSocket = require('ws');
const http = require('http');

// Render auto-assigns a port, or we use 10000
const port = process.env.PORT || 10000;
const server = http.createServer((req, res) => {
    res.writeHead(200);
    res.end("Scriptify Magic Server is Running!");
});

const wss = new WebSocket.Server({ server });

// Rooms storage (Pin-based rooms)
const rooms = new Map();

wss.on('connection', (ws, req) => {
    // URL se Room ID (PIN) nikalna: /room/1234 -> 1234
    const urlParts = req.url.split('/');
    const roomId = urlParts[urlParts.length - 1];

    if (!roomId) {
        ws.close();
        return;
    }

    console.log(`✨ New attempt to join room: ${roomId}`);

    if (!rooms.has(roomId)) {
        rooms.set(roomId, new Set());
    }

    const room = rooms.get(roomId);
    
    if (room.size >= 2) {
        console.log(`❌ Room ${roomId} is full!`);
        ws.send(JSON.stringify({ type: 'error', message: 'Room full' }));
        ws.close();
        return;
    }

    room.add(ws);
    ws.roomId = roomId;
    console.log(`✅ Client joined room: ${roomId}. Total in room: ${room.size}`);

    // Agar 2 log aa gaye, toh pair ho gaye!
    if (room.size === 2) {
        room.forEach(client => {
            client.send(JSON.stringify({ type: 'paired', roomId: roomId }));
        });
        console.log(`🚀 Room ${roomId} is now PAIRED!`);
    }

    ws.on('message', (data) => {
        // Ek phone se doosre phone ko message bhej do
        const message = data.toString();
        const targetRoom = rooms.get(ws.roomId);
        
        if (targetRoom) {
            targetRoom.forEach(client => {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(message);
                }
            });
        }
    });

    ws.on('close', () => {
        const room = rooms.get(ws.roomId);
        if (room) {
            room.delete(ws);
            if (room.size === 0) {
                rooms.delete(ws.roomId);
            }
        }
        console.log(`🔌 Client left room: ${ws.roomId}`);
    });
});

server.listen(port, () => {
    console.log(`🚀 Scriptify Pro Server running on port ${port}`);
});

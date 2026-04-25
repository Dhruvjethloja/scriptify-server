const WebSocket = require('ws');
const http = require('http');

// Server creation
const server = http.createServer();
const wss = new WebSocket.Server({ server });

// Rooms storage: { roomId: [client1, client2] }
const rooms = {};

wss.on('connection', (ws, req) => {
    let currentRoomId = null;

    ws.on('message', (message) => {
        const data = JSON.parse(message);

        // 1. Join Room Logic
        if (data.type === 'join') {
            currentRoomId = data.roomId;
            if (!rooms[currentRoomId]) {
                rooms[currentRoomId] = [];
            }
            if (rooms[currentRoomId].length < 2) {
                rooms[currentRoomId].push(ws);
                console.log(`Peer joined room: ${currentRoomId}`);
                
                if (rooms[currentRoomId].length === 2) {
                    // Tell both phones they are paired!
                    rooms[currentRoomId].forEach(client => {
                        client.send(JSON.stringify({ type: 'paired' }));
                    });
                }
            }
        }

        // 2. Broadcast data (Gestures/Files) to the other peer in the same room
        if (rooms[currentRoomId]) {
            rooms[currentRoomId].forEach(client => {
                if (client !== ws && client.readyState === WebSocket.OPEN) {
                    client.send(message.toString());
                }
            });
        }
    });

    ws.on('close', () => {
        if (currentRoomId && rooms[currentRoomId]) {
            rooms[currentRoomId] = rooms[currentRoomId].filter(client => client !== ws);
            if (rooms[currentRoomId].length === 0) delete rooms[currentRoomId];
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Scriptify Server is running on port ${PORT}`);
});
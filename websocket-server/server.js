const { WebSocketServer } = require('ws');
const amqp = require('amqplib');

const PORT = process.env.PORT || 8080;
const RABBITMQ_HOST = process.env.RABBITMQ_HOST || 'localhost';
const RABBITMQ_PORT = process.env.RABBITMQ_PORT || 5672;
const RABBITMQ_USER = process.env.RABBITMQ_USER || 'guest';
const RABBITMQ_PASS = process.env.RABBITMQ_PASS || 'guest';

const rabbitmqUrl = `amqp://${RABBITMQ_USER}:${RABBITMQ_PASS}@${RABBITMQ_HOST}:${RABBITMQ_PORT}`;

// Initialize WebSocket Server
const wss = new WebSocketServer({ port: PORT });
console.log(`[WebSocket] Server running on ws://0.0.0.0:${PORT}`);

// Active Client Connections
const clients = new Set();

wss.on('connection', (ws) => {
    console.log(`[WebSocket] Client connected. Total clients: ${clients.size + 1}`);
    clients.add(ws);

    // Send a welcome message
    ws.send(JSON.stringify({ type: 'sys', message: 'Connected to Real-Time DevOps WebSocket stream.' }));

    ws.on('close', () => {
        clients.delete(ws);
        console.log(`[WebSocket] Client disconnected. Total clients: ${clients.size}`);
    });

    ws.on('error', (err) => {
        console.error('[WebSocket] Client connection error:', err.message);
    });
});

// Broadcast helper
function broadcast(message) {
    const data = typeof message === 'string' ? message : JSON.stringify(message);
    for (const client of clients) {
        if (client.readyState === 1) { // OPEN state
            client.send(data);
        }
    }
}

// Connect to RabbitMQ with automatic retries
async function connectRabbitMQ() {
    let attempts = 0;
    const maxAttempts = 15;
    const delay = 3000; // 3 seconds

    while (attempts < maxAttempts) {
        try {
            attempts++;
            console.log(`[AMQP] Connecting to RabbitMQ (attempt ${attempts}/${maxAttempts})...`);
            
            const connection = await amqp.connect(rabbitmqUrl);
            const channel = await connection.createChannel();
            
            console.log('[AMQP] Connected to RabbitMQ successfully!');

            const exchangeName = 'devops_exchange';
            
            // Ensure exchange exists
            await channel.assertExchange(exchangeName, 'direct', { durable: true });
            
            // Create a temporary private queue for the WebSocket server
            const q = await channel.assertQueue('', { exclusive: true, autoDelete: true });
            console.log(`[AMQP] Temporary queue created: ${q.queue}`);

            // Bind the queue to our routing keys
            const routingKeys = ['devops.metrics', 'devops.logs', 'devops.incidents'];
            for (const key of routingKeys) {
                await channel.bindQueue(q.queue, exchangeName, key);
                console.log(`[AMQP] Bound queue to routing key: ${key}`);
            }

            // Start consuming events
            channel.consume(q.queue, (msg) => {
                if (msg !== null) {
                    try {
                        const content = JSON.parse(msg.content.toString());
                        // Broadcast directly to all WebSocket clients
                        broadcast(content);
                        channel.ack(msg);
                    } catch (parseErr) {
                        console.error('[AMQP] Parse error:', parseErr.message);
                        channel.nack(msg, false, false); // discard malformed JSON
                    }
                }
            }, { noAck: false });

            // Handle connection close / errors
            connection.on('close', () => {
                console.warn('[AMQP] Connection closed. Reconnecting in 5s...');
                setTimeout(connectRabbitMQ, 5000);
            });

            connection.on('error', (err) => {
                console.error('[AMQP] Connection error:', err.message);
            });

            return; // connection established successfully
        } catch (err) {
            console.error(`[AMQP] Connection failed: ${err.message}`);
            if (attempts < maxAttempts) {
                console.log(`[AMQP] Retrying in ${delay / 1000}s...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            } else {
                console.error('[AMQP] Max connection attempts reached. Exiting.');
                process.exit(1);
            }
        }
    }
}

connectRabbitMQ();

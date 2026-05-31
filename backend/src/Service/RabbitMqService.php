<?php

namespace App\Service;

use PhpAmqpLib\Connection\AMQPStreamConnection;
use PhpAmqpLib\Message\AMQPMessage;

class RabbitMqService
{
    private ?AMQPStreamConnection $connection = null;
    private $channel = null;
    private string $host;
    private int $port;
    private string $user;
    private string $pass;
    private string $exchange = 'devops_exchange';

    public function __construct()
    {
        $this->host = getenv('RABBITMQ_HOST') ?: 'rabbitmq';
        $this->port = (int)(getenv('RABBITMQ_PORT') ?: 5672);
        $this->user = getenv('RABBITMQ_USER') ?: 'guest';
        $this->pass = getenv('RABBITMQ_PASS') ?: 'guest';
    }

    private function connect(): void
    {
        if ($this->connection === null) {
            $this->connection = new AMQPStreamConnection(
                $this->host,
                $this->port,
                $this->user,
                $this->pass
            );
            $this->channel = $this->connection->channel();
            
            // Declare devops_exchange as direct, durable=true
            $this->channel->exchange_declare(
                $this->exchange,
                'direct',
                false,
                true,
                false
            );
        }
    }

    public function publish(string $routingKey, array $data): void
    {
        $this->connect();
        
        $payload = json_encode(array_merge([
            'timestamp' => date('c'),
            'routing_key' => $routingKey
        ], $data));

        $msg = new AMQPMessage(
            $payload,
            ['content_type' => 'application/json', 'delivery_mode' => AMQPMessage::DELIVERY_MODE_PERSISTENT]
        );

        $this->channel->basic_publish($msg, $this->exchange, $routingKey);
    }

    public function __destruct()
    {
        if ($this->channel) {
            $this->channel->close();
        }
        if ($this->connection) {
            $this->connection->close();
        }
    }
}

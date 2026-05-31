<?php

namespace App\Command;

use App\Service\RabbitMqService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

#[AsCommand(
    name: 'app:simulate-metrics',
    description: 'Simulates live DevOps server metrics and system events, publishing them to RabbitMQ.',
)]
class SimulateMetricsCommand extends Command
{
    private RabbitMqService $rabbitMqService;
    private string $incidentsFile;

    public function __construct(RabbitMqService $rabbitMqService)
    {
        parent::__construct();
        $this->rabbitMqService = $rabbitMqService;
        $this->incidentsFile = dirname(__DIR__, 2) . '/var/incidents.json';
        
        // Ensure var directory exists
        $varDir = dirname($this->incidentsFile);
        if (!is_dir($varDir)) {
            mkdir($varDir, 0777, true);
        }
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $output->writeln('<info>Starting DevOps metrics simulation daemon...</info>');
        $step = 0;

        // Initialize empty incidents file if not exists
        if (!file_exists($this->incidentsFile)) {
            file_put_contents($this->incidentsFile, json_encode([]));
        }

        while (true) {
            $step++;
            $time = time();

            // 1. Generate Waveform-driven Metrics for smooth charts
            $webCpu = max(5, min(99, 45 + 20 * sin($step / 15) + rand(-5, 5)));
            $webRam = max(10, min(99, 52 + 5 * sin($step / 50) + rand(-1, 1)));
            $webDisk = 34.2 + ($step * 0.0001) % 10;
            $webNet = max(10, 150 + 80 * cos($step / 10) + rand(-20, 20));

            $dbCpu = max(5, min(99, 20 + 8 * sin($step / 30) + rand(-2, 2)));
            $dbRam = max(10, min(99, 74 + 2 * cos($step / 100) + rand(-1, 1)));
            $dbDisk = 68.7 + ($step * 0.0003) % 20;
            $dbNet = max(5, 45 + 15 * sin($step / 15) + rand(-5, 5));

            $cacheCpu = max(5, min(99, 12 + 4 * sin($step / 8) + rand(-1, 1)));
            $cacheRam = max(10, min(99, 84 + 10 * sin($step / 40) + rand(-2, 2)));
            $cacheDisk = 12.4;
            $cacheNet = max(50, 480 + 150 * sin($step / 12) + rand(-50, 50));

            // Load active incidents to check statuses
            $incidents = json_decode(file_get_contents($this->incidentsFile), true) ?: [];
            $hasDbOutage = false;
            $hasTrafficSurge = false;

            foreach ($incidents as $inc) {
                if ($inc['status'] === 'active') {
                    if ($inc['type'] === 'db_outage') {
                        $hasDbOutage = true;
                    }
                    if ($inc['type'] === 'traffic_surge') {
                        $hasTrafficSurge = true;
                    }
                }
            }

            // Adjust metrics if active incidents are running
            if ($hasDbOutage) {
                $dbCpu = max(90, 95 + rand(-2, 2));
                $webCpu = max(80, 85 + rand(-5, 5));
                $webNet = max(5, 10 + rand(-5, 5)); // traffic drops because DB is dead
            }
            if ($hasTrafficSurge) {
                $webCpu = max(85, 90 + rand(-4, 4));
                $webNet = max(800, 950 + rand(-50, 50));
                $cacheCpu = max(60, 75 + rand(-5, 5));
            }

            $metrics = [
                'type' => 'metrics',
                'data' => [
                    'Web-01' => [
                        'cpu' => round($webCpu, 1),
                        'ram' => round($webRam, 1),
                        'disk' => round($webDisk, 1),
                        'network' => round($webNet, 1),
                        'status' => $webCpu > 85 ? 'warning' : 'healthy'
                    ],
                    'DB-01' => [
                        'cpu' => round($dbCpu, 1),
                        'ram' => round($dbRam, 1),
                        'disk' => round($dbDisk, 1),
                        'network' => round($dbNet, 1),
                        'status' => $dbCpu > 90 ? 'critical' : ($dbCpu > 70 ? 'warning' : 'healthy')
                    ],
                    'Cache-01' => [
                        'cpu' => round($cacheCpu, 1),
                        'ram' => round($cacheRam, 1),
                        'disk' => round($cacheDisk, 1),
                        'network' => round($cacheNet, 1),
                        'status' => $cacheRam > 90 ? 'warning' : 'healthy'
                    ]
                ]
            ];

            // Publish metrics
            $this->rabbitMqService->publish('devops.metrics', $metrics);

            // 2. Random System Log simulation
            if (rand(1, 10) > 7) {
                $logLevels = ['info', 'info', 'info', 'warning'];
                $level = $logLevels[array_rand($logLevels)];
                $nodes = ['Web-01', 'DB-01', 'Cache-01'];
                $node = $nodes[array_rand($nodes)];
                
                $templates = [
                    'info' => [
                        "Nginx access log: GET /api/v1/status 200 OK - 4.2ms",
                        "Cron job 'cleanup:old-sessions' completed successfully.",
                        "Database connection pool verified - 24 active sessions.",
                        "Redis key eviction policy executed: freed 1.2MB."
                    ],
                    'warning' => [
                        "Slow query detected: SELECT * FROM actions WHERE user_id = ... (145ms)",
                        "Webserver disk usage exceeding 75% threshold.",
                        "TCP connection pool latency spiked to 45ms.",
                        "Cache-01 eviction rate rising above normal levels."
                    ]
                ];

                $message = $templates[$level][array_rand($templates[$level])];
                
                $logEvent = [
                    'type' => 'log',
                    'log' => [
                        'id' => uniqid('log_', true),
                        'timestamp' => date('H:i:s'),
                        'node' => $node,
                        'level' => $level,
                        'message' => $message
                    ]
                ];
                $this->rabbitMqService->publish('devops.logs', $logEvent);
            }

            // 3. Random Incident Generator (0.5% chance per second)
            if (rand(1, 200) === 42 && count($incidents) < 5) {
                $incidentTypes = [
                    [
                        'type' => 'high_error_rate',
                        'server' => 'Web-01',
                        'title' => 'High HTTP 5xx Errors',
                        'description' => 'Web frontend is experiencing a surge in 502/504 gateways.',
                        'severity' => 'critical'
                    ],
                    [
                        'type' => 'ram_exhaustion',
                        'server' => 'Cache-01',
                        'title' => 'RAM Saturation Warning',
                        'description' => 'Cache server RAM utilization is at 94% with heavy swap activity.',
                        'severity' => 'warning'
                    ],
                    [
                        'type' => 'disk_alert',
                        'server' => 'DB-01',
                        'title' => 'Disk Space Alert',
                        'description' => 'Database storage array is rapidly filling up due to binary logs.',
                        'severity' => 'warning'
                    ]
                ];
                
                $incTemplate = $incidentTypes[array_rand($incidentTypes)];
                
                // Check if this type of incident is already active
                $alreadyActive = false;
                foreach ($incidents as $inc) {
                    if ($inc['type'] === $incTemplate['type'] && $inc['status'] === 'active') {
                        $alreadyActive = true;
                        break;
                    }
                }

                if (!$alreadyActive) {
                    $newIncident = [
                        'id' => uniqid('inc_', true),
                        'type' => $incTemplate['type'],
                        'server' => $incTemplate['server'],
                        'title' => $incTemplate['title'],
                        'description' => $incTemplate['description'],
                        'severity' => $incTemplate['severity'],
                        'created_at' => date('H:i:s'),
                        'status' => 'active'
                    ];

                    $incidents[] = $newIncident;
                    file_put_contents($this->incidentsFile, json_encode($incidents, JSON_PRETTY_PRINT));

                    // Broadcast
                    $this->rabbitMqService->publish('devops.incidents', [
                        'type' => 'incident_new',
                        'incident' => $newIncident
                    ]);

                    // Also publish high priority critical log
                    $this->rabbitMqService->publish('devops.logs', [
                        'type' => 'log',
                        'log' => [
                            'id' => uniqid('log_', true),
                            'timestamp' => date('H:i:s'),
                            'node' => $newIncident['server'],
                            'level' => 'critical',
                            'message' => "CRITICAL INCIDENT TRIGGERED: {$newIncident['title']} - {$newIncident['description']}"
                        ]
                    ]);
                }
            }

            sleep(1);
        }

        return Command::SUCCESS;
    }
}

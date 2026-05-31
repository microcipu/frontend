<?php

namespace App\Controller;

use App\Service\RabbitMqService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Annotation\Route;

#[Route('/api/incidents')]
class IncidentController extends AbstractController
{
    private RabbitMqService $rabbitMqService;
    private string $incidentsFile;

    public function __construct(RabbitMqService $rabbitMqService)
    {
        $this->rabbitMqService = $rabbitMqService;
        $this->incidentsFile = dirname(__DIR__, 2) . '/var/incidents.json';
    }

    private function getCorsResponse(array $data, int $status = Response::HTTP_OK): JsonResponse
    {
        $response = new JsonResponse($data, $status);
        $response->headers->set('Access-Control-Allow-Origin', '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type');
        return $response;
    }

    #[Route('', name: 'get_incidents', methods: ['GET', 'OPTIONS'])]
    public function getIncidents(Request $request): JsonResponse
    {
        if ($request->getMethod() === 'OPTIONS') {
            return $this->getCorsResponse([]);
        }

        if (!file_exists($this->incidentsFile)) {
            return $this->getCorsResponse([]);
        }

        $incidents = json_decode(file_get_contents($this->incidentsFile), true) ?: [];
        // Only return active incidents
        $activeIncidents = array_values(array_filter($incidents, function ($inc) {
            return $inc['status'] === 'active';
        }));

        return $this->getCorsResponse($activeIncidents);
    }

    #[Route('/{id}/resolve', name: 'resolve_incident', methods: ['POST', 'OPTIONS'])]
    public function resolveIncident(string $id, Request $request): JsonResponse
    {
        if ($request->getMethod() === 'OPTIONS') {
            return $this->getCorsResponse([]);
        }

        if (!file_exists($this->incidentsFile)) {
            return $this->getCorsResponse(['error' => 'No incidents found'], Response::HTTP_NOT_FOUND);
        }

        $incidents = json_decode(file_get_contents($this->incidentsFile), true) ?: [];
        $found = false;
        $resolvedIncident = null;

        foreach ($incidents as &$inc) {
            if ($inc['id'] === $id && $inc['status'] === 'active') {
                $inc['status'] = 'resolved';
                $inc['resolved_at'] = date('H:i:s');
                $found = true;
                $resolvedIncident = $inc;
                break;
            }
        }

        if (!$found) {
            return $this->getCorsResponse(['error' => 'Active incident not found'], Response::HTTP_NOT_FOUND);
        }

        // Save back
        file_put_contents($this->incidentsFile, json_encode($incidents, JSON_PRETTY_PRINT));

        // 1. Broadcast Resolution event to RabbitMQ
        $this->rabbitMqService->publish('devops.incidents', [
            'type' => 'incident_resolved',
            'id' => $id,
            'server' => $resolvedIncident['server']
        ]);

        // 2. Broadcast Recovery Log
        $this->rabbitMqService->publish('devops.logs', [
            'type' => 'log',
            'log' => [
                'id' => uniqid('log_', true),
                'timestamp' => date('H:i:s'),
                'node' => $resolvedIncident['server'],
                'level' => 'info',
                'message' => "RECOVERY: Incident resolved - {$resolvedIncident['title']} on {$resolvedIncident['server']}"
            ]
        ]);

        return $this->getCorsResponse(['success' => true, 'incident' => $resolvedIncident]);
    }

    #[Route('/simulate', name: 'simulate_incident', methods: ['POST', 'OPTIONS'])]
    public function simulateIncident(Request $request): JsonResponse
    {
        if ($request->getMethod() === 'OPTIONS') {
            return $this->getCorsResponse([]);
        }

        $content = json_decode($request->getContent(), true);
        $type = $content['type'] ?? 'traffic_surge';

        if (!file_exists($this->incidentsFile)) {
            file_put_contents($this->incidentsFile, json_encode([]));
        }

        $incidents = json_decode(file_get_contents($this->incidentsFile), true) ?: [];

        // Check if there is already an active incident of this type
        foreach ($incidents as $inc) {
            if ($inc['type'] === $type && $inc['status'] === 'active') {
                return $this->getCorsResponse(['error' => 'This incident is already active'], Response::HTTP_BAD_REQUEST);
            }
        }

        $newIncident = null;
        if ($type === 'db_outage') {
            $newIncident = [
                'id' => uniqid('inc_', true),
                'type' => 'db_outage',
                'server' => 'DB-01',
                'title' => 'Database Deadlock & Outage',
                'description' => 'Heavy transaction lock on product catalog tables. Core services degraded.',
                'severity' => 'critical',
                'created_at' => date('H:i:s'),
                'status' => 'active'
            ];
        } else {
            // Default: traffic_surge
            $newIncident = [
                'id' => uniqid('inc_', true),
                'type' => 'traffic_surge',
                'server' => 'Web-01',
                'title' => 'Flash Traffic Surge',
                'description' => 'Incoming connection throughput spiked 10x due to viral social media mention.',
                'severity' => 'warning',
                'created_at' => date('H:i:s'),
                'status' => 'active'
            ];
        }

        $incidents[] = $newIncident;
        file_put_contents($this->incidentsFile, json_encode($incidents, JSON_PRETTY_PRINT));

        // 1. Broadcast incident
        $this->rabbitMqService->publish('devops.incidents', [
            'type' => 'incident_new',
            'incident' => $newIncident
        ]);

        // 2. Broadcast critical log
        $this->rabbitMqService->publish('devops.logs', [
            'type' => 'log',
            'log' => [
                'id' => uniqid('log_', true),
                'timestamp' => date('H:i:s'),
                'node' => $newIncident['server'],
                'level' => 'critical',
                'message' => "ALERT SYSTEM TRIGGERED: {$newIncident['title']} ({$newIncident['severity']}) - {$newIncident['description']}"
            ]
        ]);

        return $this->getCorsResponse(['success' => true, 'incident' => $newIncident]);
    }
}

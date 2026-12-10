<?php

namespace App\Controllers;

class StatsController extends ApiController
{
    public function index()
    {
        $this->guard();
        $db = $this->db();
        if (!$db->fieldExists('is_active', 'pitch_leads')) {
            try {
                $forge = \Config\Database::forge();
                $forge->addColumn('pitch_leads', [
                    'is_active' => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 1, 'null' => false]
                ]);
            } catch (\Throwable $e) {}
        }
        $leads = (int) $db->table('pitch_leads')->countAllResults();
        $hasIsActive = $db->fieldExists('is_active', 'pitch_leads');
        $activeLeads = $hasIsActive
            ? (int) $db->table('pitch_leads')->where('is_active', 1)->countAllResults()
            : $leads;
        $disabledLeads = $hasIsActive
            ? (int) $db->table('pitch_leads')->where('is_active', 0)->countAllResults()
            : (int) $db->table('pitch_leads')->where('lead_status', 'disabled')->countAllResults();

        $calls = (int) $db->table('pitch_calls')->countAllResults();
        $completed = (int) $db->table('pitch_calls')->where('call_status', 'completed')->where('duration_sec >=', 10)->countAllResults();
        $busy = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls WHERE call_status IN ('busy','ringing','no_answer') OR (call_status='completed' AND (duration_sec < 10 OR duration_sec IS NULL))")->getRow()->n;
        $incomplete = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls WHERE call_status IN ('failed','incomplete')")->getRow()->n;
        $queued = (int) $db->table('pitch_calls')->where('call_status', 'queued')->countAllResults();

        // Unique numbers (leads) that have had at least one successful call (>=10s)
        $completedNumbers = (int) $db->query(
            "SELECT COUNT(DISTINCT lead_id) n FROM pitch_calls WHERE call_status='completed' AND duration_sec >= 10"
        )->getRow()->n;

        // If pitch_leads table is empty (leads were deleted/not imported),
        // fall back to counting unique contacts from pitch_calls
        if ($leads === 0 && $calls > 0) {
            $leads = (int) $db->query("SELECT COUNT(DISTINCT lead_id) n FROM pitch_calls WHERE lead_id IS NOT NULL")->getRow()->n;
            $activeLeads = $leads;
        }

        // Pending queue: leads not yet completed with a call >= 10s
        // If pitch_leads is empty, calculate from calls: total unique contacts minus completed ones
        if ($db->table('pitch_leads')->countAllResults() === 0 && $calls > 0) {
            $totalUnique = (int) $db->query("SELECT COUNT(DISTINCT lead_id) n FROM pitch_calls WHERE lead_id IS NOT NULL")->getRow()->n;
            $pendingQueue = max(0, $totalUnique - $completedNumbers);
        } else {
            $pendingQueueQuery = $hasIsActive
                ? "SELECT COUNT(*) n FROM pitch_leads WHERE is_active=1 AND id NOT IN (SELECT DISTINCT lead_id FROM pitch_calls WHERE call_status='completed' AND duration_sec >= 10)"
                : "SELECT COUNT(*) n FROM pitch_leads WHERE id NOT IN (SELECT DISTINCT lead_id FROM pitch_calls WHERE call_status='completed' AND duration_sec >= 10)";
            $pendingQueue = (int) $db->query($pendingQueueQuery)->getRow()->n;
        }

        $byInterest = $db->query('SELECT interest_status s, COUNT(*) n FROM pitch_calls WHERE interest_status IS NOT NULL GROUP BY interest_status')->getResultArray();
        $interest = [];
        foreach ($byInterest as $r) {
            $interest[$r['s']] = (int) $r['n'];
        }
        $meetings = (int) $db->query('SELECT COUNT(*) n FROM pitch_calls WHERE (it_head_call_agreed=1 OR it_head_call_date IS NOT NULL) AND it_head_call_date >= CURDATE()')->getRow()->n;
        $agentsCount = (int) $db->table('pitch_agents')->where('is_active', 1)->countAllResults();
        $accountsCount = (int) $db->table('pitch_bolna_accounts')->where('is_active', 1)->countAllResults();
        $callsToday = (int) $db->table('pitch_calls')->where('DATE(created_at)', date('Y-m-d'))->countAllResults();
        return $this->respond([
            'success' => true,
            'leads' => $leads,
            'active_leads' => $activeLeads,
            'disabled_leads' => $disabledLeads,
            'calls' => $calls,
            'completed' => $completed,
            'busy' => $busy,
            'incomplete' => $incomplete,
            'queued' => $queued,
            'pending_queue' => $pendingQueue,
            'completed_numbers' => $completedNumbers,
            'connected' => $completed,
            'connect_rate' => $calls ? round($completed * 100 / $calls) : 0,
            'interest' => $interest,
            'meetings_upcoming' => $meetings,
            'agents_count' => $agentsCount,
            'accounts_count' => $accountsCount,
            'calls_today' => $callsToday,
        ]);
    }

    public function meetings()
    {
        $this->guard();
        $db = $this->db();

        $sql = "SELECT c.id as call_id, c.lead_id, c.call_status, c.interest_status, c.interest_reason,
                    c.it_head_call_agreed, c.it_head_name, c.it_head_phone, c.it_head_call_date, c.it_head_call_time, c.it_head_call_raw,
                    c.summary, c.duration_sec, c.recording_url, c.analysis_json, c.created_at,
                    l.contact_name, l.phone, l.organization, l.designation, l.sector
                FROM pitch_calls c JOIN pitch_leads l ON l.id = c.lead_id
                WHERE (c.duration_sec >= 10 OR c.summary IS NOT NULL OR c.call_status = 'completed')
                  AND (
                      c.it_head_call_agreed = 1 
                      OR c.it_head_call_date IS NOT NULL
                      OR c.interest_status IN ('interested', 'maybe', 'callback_requested')
                      OR c.interest_reason LIKE '%call back%'
                      OR c.summary LIKE '%call back%'
                      OR c.interest_reason LIKE '%proposal%'
                      OR c.interest_reason LIKE '%brochure%'
                      OR c.interest_reason LIKE '%mail%'
                      OR c.summary LIKE '%proposal%'
                      OR c.summary LIKE '%brochure%'
                      OR c.summary LIKE '%mail%'
                      OR c.id IN (
                          SELECT DISTINCT call_id FROM pitch_call_answers 
                          WHERE (question_key LIKE '%email%' AND response_value != '') 
                             OR (question_key LIKE '%proposal%' AND response_value != '' AND response_value != 'No')
                      )
                  )
                ORDER BY 
                    (c.it_head_call_date IS NOT NULL AND c.it_head_call_date >= CURDATE()) DESC,
                    (c.it_head_call_date IS NOT NULL) DESC,
                    c.it_head_call_date ASC,
                    c.id DESC";

        $rows = $db->query($sql)->getResultArray();

        $callIds = array_column($rows, 'call_id');
        $answersByCall = [];
        if (!empty($callIds)) {
            $ansRows = $db->table('pitch_call_answers')->whereIn('call_id', $callIds)->get()->getResultArray();
            foreach ($ansRows as $ar) {
                $answersByCall[$ar['call_id']][] = $ar;
            }
        }

        $counts = [
            'all'       => count($rows),
            'meetings'  => 0,
            'callbacks' => 0,
            'followups' => 0,
            'brochures' => 0,
            'today'     => 0,
        ];

        $todayStr = date('Y-m-d');

        $formatted = array_map(function ($r) use ($answersByCall, &$counts, $todayStr) {
            $answers = $answersByCall[$r['call_id']] ?? [];
            $officialEmail = '';
            $proposalRequested = '';
            $proposalChannel = '';
            $callbackTime = '';
            $callbackRequested = '';

            foreach ($answers as $a) {
                $k = strtolower(trim($a['question_key'] ?? ''));
                $v = trim($a['response_value'] ?? '');
                if ($v === '') continue;

                if (str_contains($k, 'email') || str_contains($k, 'mail')) {
                    if ($officialEmail === '' && !str_starts_with(strtolower($v), 'not provided')) {
                        $officialEmail = $v;
                    }
                }
                if ($k === 'proposal_requested') {
                    $proposalRequested = $v;
                }
                if ($k === 'proposal_channel') {
                    $proposalChannel = $v;
                }
                if (str_contains($k, 'callback_time') || str_contains($k, 'call_back_time')) {
                    $callbackTime = $v;
                }
                if (str_contains($k, 'callback') && !str_contains($k, 'time')) {
                    $callbackRequested = $v;
                }
            }

            // Fallback: extract email from summary if not in answers
            if (empty($officialEmail) && !empty($r['summary'])) {
                if (preg_match('/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/', $r['summary'], $m)) {
                    $officialEmail = $m[0];
                }
            }

            // Determine item_type
            $itemType = 'followup';
            if ((int)($r['it_head_call_agreed'] ?? 0) === 1 || !empty($r['it_head_call_date'])) {
                $itemType = 'meeting';
                $counts['meetings']++;
            } elseif (
                strcasecmp($proposalRequested, 'yes') === 0 ||
                !empty($officialEmail) ||
                stripos($r['interest_reason'] ?? '', 'proposal') !== false ||
                stripos($r['interest_reason'] ?? '', 'brochure') !== false ||
                stripos($r['summary'] ?? '', 'proposal') !== false ||
                stripos($r['summary'] ?? '', 'brochure') !== false ||
                stripos($r['summary'] ?? '', 'email') !== false
            ) {
                $itemType = 'brochure';
                $counts['brochures']++;
            } elseif (
                $r['interest_status'] === 'callback_requested' ||
                strcasecmp($callbackRequested, 'yes') === 0 ||
                stripos($r['interest_reason'] ?? '', 'call back') !== false ||
                stripos($r['summary'] ?? '', 'call back') !== false ||
                !empty($callbackTime)
            ) {
                $itemType = 'callback';
                $counts['callbacks']++;
            } else {
                $itemType = 'followup';
                $counts['followups']++;
            }

            if (!empty($r['it_head_call_date']) && $r['it_head_call_date'] === $todayStr) {
                $counts['today']++;
            }

            return [
                'call_id'           => (int) $r['call_id'],
                'lead_id'           => (int) $r['lead_id'],
                'item_type'         => $itemType,
                'contact_name'      => $r['contact_name'],
                'phone'             => $r['phone'],
                'organization'      => $r['organization'] ?: '—',
                'designation'       => $r['designation'] ?: '—',
                'sector'            => $r['sector'] ?: 'General',
                'it_head_name'      => $r['it_head_name'],
                'it_head_phone'     => $r['it_head_phone'],
                'it_head_call_date' => $r['it_head_call_date'],
                'it_head_call_time' => $r['it_head_call_time'],
                'it_head_call_raw'  => $r['it_head_call_raw'],
                'official_email'    => $officialEmail ?: null,
                'proposal_channel'  => $proposalChannel ?: null,
                'proposal_requested'=> $proposalRequested ?: null,
                'callback_time'     => $callbackTime ?: null,
                'interest_status'   => $r['interest_status'],
                'interest_reason'   => $r['interest_reason'],
                'summary'           => $r['summary'],
                'duration_sec'      => (int) ($r['duration_sec'] ?? 0),
                'recording_url'     => $r['recording_url'] ?? null,
                'created_at'        => $r['created_at'],
            ];
        }, $rows);

        return $this->respond([
            'success' => true,
            'counts'  => $counts,
            'data'    => $formatted,
        ]);
    }
}

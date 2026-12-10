<?php

namespace App\Controllers;

/**
 * ReportsController
 * Comprehensive Sales Conversion, Pipeline Follow-up, Objection Intelligence,
 * and Telephony Spam/Fraud Health Monitoring for 1,000+ Outbound AI Calls.
 *
 * Endpoints:
 *   GET /api/reports/funnel           → funnel()
 *   GET /api/reports/action-queue     → actionQueue()
 *   GET /api/reports/objections       → objections()
 *   GET /api/reports/telephony-health → telephonyHealth()
 */
class ReportsController extends ApiController
{
    /**
     * 1. Conversion & Funnel Analysis
     */
    public function funnel()
    {
        $this->guard();
        $db = $this->db();

        $days = (int) ($this->request->getGet('days') ?? 0);
        $dateCondition = '';
        if ($days > 0) {
            $dateCondition = " AND c.created_at >= DATE_SUB(NOW(), INTERVAL {$days} DAY)";
        }

        // Top KPIs
        $totalDialed = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE 1=1 {$dateCondition}")->getRow()->n;
        $connected = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE (c.call_status = 'completed' OR c.duration_sec >= 10 OR (c.transcript IS NOT NULL AND LENGTH(c.transcript) > 50)) {$dateCondition}")->getRow()->n;
        $connectRate = $totalDialed > 0 ? min(100.0, round(($connected * 100) / $totalDialed, 1)) : 0;

        $interested = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE c.interest_status IN ('interested', 'maybe') {$dateCondition}")->getRow()->n;
        $interestedRate = $connected > 0 ? min(100.0, round(($interested * 100) / $connected, 1)) : 0;

        $meetingsScheduled = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE (c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL) {$dateCondition}")->getRow()->n;

        $proposalsRequested = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE (c.interest_reason LIKE '%proposal%' OR c.interest_reason LIKE '%mail%' OR c.interest_reason LIKE '%email%' OR c.summary LIKE '%proposal%' OR c.summary LIKE '%mail%') {$dateCondition}")->getRow()->n;

        $callbacks = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE c.interest_status = 'callback_requested' {$dateCondition}")->getRow()->n;
        $notInterested = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE c.interest_status = 'not_interested' {$dateCondition}")->getRow()->n;

        $avgDurationAll = (int) $db->query("SELECT COALESCE(AVG(c.duration_sec), 0) n FROM pitch_calls c WHERE c.duration_sec > 0 {$dateCondition}")->getRow()->n;
        $avgDurationInterested = (int) $db->query("SELECT COALESCE(AVG(c.duration_sec), 0) n FROM pitch_calls c WHERE c.interest_status IN ('interested', 'maybe') AND c.duration_sec > 0 {$dateCondition}")->getRow()->n;

        // Funnel Stages
        $engaged30 = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE (c.duration_sec >= 30 OR (c.transcript IS NOT NULL AND LENGTH(c.transcript) > 200)) {$dateCondition}")->getRow()->n;
        $inDepth60 = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls c WHERE (c.duration_sec >= 60 OR (c.transcript IS NOT NULL AND LENGTH(c.transcript) > 500)) {$dateCondition}")->getRow()->n;

        $funnelStages = [
            ['stage' => 'Dialed Calls', 'count' => $totalDialed, 'pct' => 100],
            ['stage' => 'Connected (>10s)', 'count' => $connected, 'pct' => $totalDialed > 0 ? min(100.0, round(($connected * 100) / $totalDialed, 1)) : 0],
            ['stage' => 'Engaged (>30s)', 'count' => $engaged30, 'pct' => $totalDialed > 0 ? min(100.0, round(($engaged30 * 100) / $totalDialed, 1)) : 0],
            ['stage' => 'In-depth (>60s)', 'count' => $inDepth60, 'pct' => $totalDialed > 0 ? min(100.0, round(($inDepth60 * 100) / $totalDialed, 1)) : 0],
            ['stage' => 'Interested / Converted', 'count' => $interested, 'pct' => $totalDialed > 0 ? min(100.0, round(($interested * 100) / $totalDialed, 1)) : 0],
        ];

        // Sector Breakdown
        $sectorSql = "SELECT 
                COALESCE(NULLIF(TRIM(l.sector), ''), 'General / Unassigned') as sector_name,
                COUNT(c.id) as total_calls,
                SUM(CASE WHEN c.call_status = 'completed' OR c.duration_sec >= 10 OR (c.transcript IS NOT NULL AND LENGTH(c.transcript) > 50) THEN 1 ELSE 0 END) as connected_calls,
                SUM(CASE WHEN c.interest_status IN ('interested', 'maybe') THEN 1 ELSE 0 END) as interested_count,
                SUM(CASE WHEN c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL THEN 1 ELSE 0 END) as meetings_count,
                ROUND(AVG(CASE WHEN c.duration_sec > 0 THEN c.duration_sec ELSE NULL END), 0) as avg_duration
            FROM pitch_calls c
            LEFT JOIN pitch_leads l ON l.id = c.lead_id
            WHERE 1=1 {$dateCondition}
            GROUP BY sector_name
            ORDER BY total_calls DESC";
        $sectorRows = $db->query($sectorSql)->getResultArray();

        $sectorBreakdown = array_map(function ($r) {
            $total = (int) $r['total_calls'];
            $conn  = (int) $r['connected_calls'];
            $int   = (int) $r['interested_count'];
            $meet  = (int) $r['meetings_count'];
            return [
                'sector_name'     => $r['sector_name'],
                'total_calls'     => $total,
                'connected_calls' => $conn,
                'interested_count'=> $int,
                'meetings_count'  => $meet,
                'connect_rate'    => $total > 0 ? min(100.0, round(($conn * 100) / $total, 1)) : 0,
                'conversion_rate' => $conn > 0 ? min(100.0, round(($int * 100) / $conn, 1)) : 0,
                'avg_duration'    => (int) ($r['avg_duration'] ?? 0),
            ];
        }, $sectorRows);

        // Hourly Call Pickup & Answer Rate (09:00 to 19:00)
        $hourlySql = "SELECT 
                HOUR(c.created_at) as call_hour,
                COUNT(*) as total_calls,
                SUM(CASE WHEN c.call_status = 'completed' OR c.duration_sec >= 10 OR (c.transcript IS NOT NULL AND LENGTH(c.transcript) > 50) THEN 1 ELSE 0 END) as connected_calls,
                SUM(CASE WHEN c.interest_status IN ('interested', 'maybe') THEN 1 ELSE 0 END) as interested_calls
            FROM pitch_calls c
            WHERE c.created_at IS NOT NULL {$dateCondition}
            GROUP BY call_hour
            HAVING call_hour BETWEEN 8 AND 20
            ORDER BY call_hour ASC";
        $hourlyRows = $db->query($hourlySql)->getResultArray();

        $hourlyDistribution = array_map(function ($h) {
            $tot = (int) $h['total_calls'];
            $con = (int) $h['connected_calls'];
            $hr = (int) $h['call_hour'];
            $displayHour = $hr > 12 ? ($hr - 12) . ' PM' : ($hr === 12 ? '12 PM' : $hr . ' AM');
            return [
                'hour'            => $hr,
                'display_hour'    => $displayHour,
                'total_calls'     => $tot,
                'connected_calls' => $con,
                'connect_rate'    => $tot > 0 ? min(100.0, round(($con * 100) / $tot, 1)) : 0,
                'interested_calls'=> (int) $h['interested_calls'],
            ];
        }, $hourlyRows);

        // Workflow Breakdown & Channels from extracted answers and calls
        $wfManual = (int) $db->query("SELECT COUNT(DISTINCT c.id) n
            FROM pitch_calls c
            LEFT JOIN pitch_call_answers a ON a.call_id = c.id
            WHERE 1=1 {$dateCondition} AND (
                (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%manual%' OR a.response_value = '100%_manual'))
                OR (a.question_key LIKE '%process%' AND a.response_value LIKE '%manual%')
                OR (a.question_key LIKE '%challenges%' AND a.response_value LIKE '%manual%')
                OR c.summary LIKE '%manual%'
                OR c.summary LIKE '%register%'
            )")->getRow()->n;

        $wfHybrid = (int) $db->query("SELECT COUNT(DISTINCT c.id) n
            FROM pitch_calls c
            LEFT JOIN pitch_call_answers a ON a.call_id = c.id
            WHERE 1=1 {$dateCondition} AND (
                (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%hybrid%' OR a.response_value = 'hybrid_partial'))
                OR (a.question_key LIKE '%process%' AND a.response_value LIKE '%hybrid%')
                OR c.summary LIKE '%hybrid%'
                OR c.summary LIKE '%excel%'
                OR c.summary LIKE '%spreadsheet%'
            )")->getRow()->n;

        $wfAutomated = (int) $db->query("SELECT COUNT(DISTINCT c.id) n
            FROM pitch_calls c
            LEFT JOIN pitch_call_answers a ON a.call_id = c.id
            WHERE 1=1 {$dateCondition} AND (
                (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%automated%' OR a.response_value = 'fully_automated'))
                OR (a.question_key LIKE '%software%' AND a.response_value != '' AND a.response_value NOT LIKE '%none%' AND a.response_value NOT LIKE '%not%')
                OR (a.question_key LIKE '%process%' AND (a.response_value LIKE '%software%' OR a.response_value LIKE '%erp%' OR a.response_value LIKE '%portal%'))
                OR c.summary LIKE '%software%'
                OR c.summary LIKE '%erp%'
                OR c.summary LIKE '%portal%'
            )")->getRow()->n;

        // Outreach Outcome Preferences (Confirmed Meetings vs Callback/Send Mail with No Fixed Meeting Time)
        $outcomeMeetings = (int) $db->query("SELECT COUNT(DISTINCT c.id) n
            FROM pitch_calls c
            WHERE 1=1 {$dateCondition} AND (c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL)")->getRow()->n;

        $outcomeCallbackOrMail = (int) $db->query("SELECT COUNT(DISTINCT c.id) n
            FROM pitch_calls c
            LEFT JOIN pitch_call_answers a ON a.call_id = c.id
            WHERE 1=1 {$dateCondition}
              AND (c.it_head_call_agreed != 1 OR c.it_head_call_agreed IS NULL)
              AND c.it_head_call_date IS NULL
              AND (
                  c.interest_status = 'callback_requested'
                  OR c.interest_reason LIKE '%call back%'
                  OR c.summary LIKE '%call back%'
                  OR c.interest_reason LIKE '%mail%'
                  OR c.interest_reason LIKE '%proposal%'
                  OR c.summary LIKE '%mail%'
                  OR c.summary LIKE '%proposal%'
                  OR (a.question_key LIKE '%email%' AND a.response_value != '' AND a.response_value NOT LIKE '%not%')
                  OR (a.question_key LIKE '%callback%' AND a.response_value != '' AND a.response_value NOT LIKE '%not%')
                  OR (a.question_key LIKE '%proposal%' AND a.response_value = 'Yes')
              )")->getRow()->n;

        return $this->respond([
            'success' => true,
            'kpis' => [
                'total_dialed'           => $totalDialed,
                'connected'              => $connected,
                'connect_rate'           => $connectRate,
                'interested'             => $interested,
                'interested_rate'        => $interestedRate,
                'meetings_scheduled'     => $meetingsScheduled,
                'proposals_requested'    => $proposalsRequested,
                'callbacks'              => $callbacks,
                'not_interested'         => $notInterested,
                'avg_duration_all'       => $avgDurationAll,
                'avg_duration_interested'=> $avgDurationInterested,
            ],
            'funnel_stages'       => $funnelStages,
            'sector_breakdown'    => $sectorBreakdown,
            'hourly_distribution'=> $hourlyDistribution,
            'workflow_breakdown'  => [
                'manual'    => $wfManual,
                'hybrid'    => $wfHybrid,
                'automated' => $wfAutomated,
            ],
            'outcome_breakdown'   => [
                'callback_or_mail' => $outcomeCallbackOrMail,
                'meetings'         => $outcomeMeetings,
            ],
            'channel_breakdown'   => [
                'callback_or_mail' => $outcomeCallbackOrMail,
                'meetings'         => $outcomeMeetings,
                'email'            => $outcomeCallbackOrMail,
                'whatsapp'         => $outcomeMeetings,
            ],
        ]);
    }

    /**
     * 2. Action Queue & Follow-up Pipeline
     */
    public function actionQueue()
    {
        $this->guard();
        $db = $this->db();

        $tab = trim((string)($this->request->getGet('tab') ?? 'all'));
        $search = trim((string)($this->request->getGet('search') ?? ''));
        $sector = trim((string)($this->request->getGet('sector') ?? ''));
        $page = max(1, (int)($this->request->getGet('page') ?? 1));
        $limit = max(5, min(200, (int)($this->request->getGet('limit') ?? 20)));
        $offset = ($page - 1) * $limit;

        // Base query selecting actionable interested/maybe/callback calls
        $baseSql = "FROM pitch_calls c
            JOIN pitch_leads l ON l.id = c.lead_id
            LEFT JOIN pitch_agents a ON a.id = c.agent_id
            WHERE (
                c.it_head_call_agreed = 1
                OR c.it_head_call_date IS NOT NULL
                OR c.interest_status IN ('interested', 'maybe', 'callback_requested')
                OR l.lead_status IN ('interested', 'meeting_scheduled', 'callback')
            )";

        if ($tab === 'meetings') {
            $baseSql .= " AND (c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL)";
        } elseif ($tab === 'proposals') {
            $baseSql .= " AND (c.interest_reason LIKE '%proposal%' OR c.interest_reason LIKE '%mail%' OR c.summary LIKE '%proposal%' OR c.summary LIKE '%mail%' OR c.analysis_json LIKE '%proposal%')";
        } elseif ($tab === 'callbacks') {
            $baseSql .= " AND (c.interest_status = 'callback_requested' OR l.lead_status = 'callback')";
        }

        if ($sector !== '') {
            $escapedSector = $db->escape($sector);
            $baseSql .= " AND l.sector = {$escapedSector}";
        }

        if ($search !== '') {
            $escaped = $db->escapeLikeString($search);
            $baseSql .= " AND (l.contact_name LIKE '%{$escaped}%' OR l.phone LIKE '%{$escaped}%' OR l.organization LIKE '%{$escaped}%' OR c.it_head_name LIKE '%{$escaped}%')";
        }

        // Count totals
        $totalRows = (int) $db->query("SELECT COUNT(c.id) as n {$baseSql}")->getRow()->n;

        // Counters for tabs
        $hotCount = (int) $db->query("SELECT COUNT(c.id) as n FROM pitch_calls c JOIN pitch_leads l ON l.id = c.lead_id WHERE (c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL)")->getRow()->n;
        $proposalCount = (int) $db->query("SELECT COUNT(c.id) as n FROM pitch_calls c JOIN pitch_leads l ON l.id = c.lead_id WHERE (c.interest_reason LIKE '%proposal%' OR c.interest_reason LIKE '%mail%' OR c.summary LIKE '%proposal%' OR c.summary LIKE '%mail%' OR c.analysis_json LIKE '%proposal%')")->getRow()->n;
        $callbackCount = (int) $db->query("SELECT COUNT(c.id) as n FROM pitch_calls c JOIN pitch_leads l ON l.id = c.lead_id WHERE (c.interest_status = 'callback_requested' OR l.lead_status = 'callback')")->getRow()->n;

        // Data rows
        $dataSql = "SELECT 
                c.id as call_id,
                c.lead_id,
                c.call_status,
                c.interest_status,
                c.interest_reason,
                c.it_head_call_agreed,
                c.it_head_name,
                c.it_head_phone,
                c.it_head_call_date,
                c.it_head_call_time,
                c.it_head_call_raw,
                c.summary,
                c.duration_sec,
                c.recording_url,
                c.analysis_json,
                c.created_at,
                l.contact_name,
                l.phone,
                l.organization,
                l.designation,
                l.sector,
                l.state,
                l.district,
                l.notes as lead_notes,
                a.name as agent_name
            {$baseSql}
            ORDER BY 
                (c.it_head_call_date IS NOT NULL AND c.it_head_call_date >= CURDATE()) DESC,
                c.id DESC
            LIMIT {$limit} OFFSET {$offset}";

        $rows = $db->query($dataSql)->getResultArray();

        // Extract answers and email for each row
        $callIds = array_column($rows, 'call_id');
        $answersByCall = [];
        if (!empty($callIds)) {
            $ansRows = $db->table('pitch_call_answers')->whereIn('call_id', $callIds)->get()->getResultArray();
            foreach ($ansRows as $ar) {
                $answersByCall[$ar['call_id']][] = $ar;
            }
        }

        $formatted = array_map(function ($r) use ($answersByCall) {
            $answers = $answersByCall[$r['call_id']] ?? [];
            $officialEmail = '';
            $workflowMode = '';
            $existingSoftware = '';
            $proposalRequested = '';
            $proposalChannel = '';
            $whatsappConsent = '';
            $referredDecisionMaker = '';

            // Check answers for extended fields
            foreach ($answers as $a) {
                $rawK = trim($a['question_key'] ?? '');
                $k = strtolower(str_replace(' ', '_', $rawK));
                $v = trim($a['response_value'] ?? '');
                if ($v === '') continue;

                if (str_contains($k, 'email') || str_contains($k, 'mail')) {
                    if ($officialEmail === '' && (str_contains($v, '@') || !str_starts_with(strtolower($v), 'not'))) {
                        $officialEmail = $v;
                    }
                }
                if ($k === 'existing_workflow_mode' || str_contains($k, 'workflow') || str_contains($k, 'process')) {
                    if ($workflowMode === '') $workflowMode = $v;
                }
                if ($k === 'existing_software_name' || str_contains($k, 'software')) {
                    if ($existingSoftware === '') $existingSoftware = $v;
                }
                if ($k === 'proposal_requested' || str_contains($k, 'proposal_req')) {
                    if ($proposalRequested === '') $proposalRequested = $v;
                }
                if ($k === 'proposal_channel' || str_contains($k, 'channel') || str_contains($k, 'follow_up_channel')) {
                    if ($proposalChannel === '') $proposalChannel = $v;
                }
                if ($k === 'whatsapp_consent' || str_contains($k, 'whatsapp')) {
                    if ($whatsappConsent === '') $whatsappConsent = $v;
                }
                if ($k === 'referred_decision_maker' || str_contains($k, 'decision_maker')) {
                    if ($referredDecisionMaker === '') $referredDecisionMaker = $v;
                }
            }

            // Fallback: check analysis_json
            if (!empty($r['analysis_json'])) {
                $decoded = json_decode($r['analysis_json'], true);
                if (is_array($decoded)) {
                    if ($officialEmail === '') $officialEmail = $decoded['official_email'] ?? $decoded['email'] ?? '';
                    if ($workflowMode === '') $workflowMode = $decoded['existing_workflow_mode'] ?? '';
                    if ($existingSoftware === '') $existingSoftware = $decoded['existing_software_name'] ?? '';
                    if ($proposalRequested === '') $proposalRequested = $decoded['proposal_requested'] ?? '';
                    if ($proposalChannel === '') $proposalChannel = $decoded['proposal_channel'] ?? '';
                    if ($whatsappConsent === '') $whatsappConsent = $decoded['whatsapp_consent'] ?? '';
                    if ($referredDecisionMaker === '') $referredDecisionMaker = $decoded['referred_decision_maker'] ?? '';
                }
            }

            // Categorize priority
            $priority = 'WARM_FOLLOWUP';
            $badgeColor = '#0284c7';
            $badgeBg = '#e0f2fe';
            $actionLabel = 'Follow-up';

            if ((int)$r['it_head_call_agreed'] === 1 || !empty($r['it_head_call_date'])) {
                $priority = 'HOT_MEETING';
                $badgeColor = '#16a34a';
                $badgeBg = '#dcfce7';
                $actionLabel = 'Meeting Scheduled';
            } elseif (
                strcasecmp($proposalRequested, 'yes') === 0 ||
                stripos($r['interest_reason'] ?? '', 'proposal') !== false ||
                stripos($r['summary'] ?? '', 'proposal') !== false ||
                $officialEmail !== ''
            ) {
                $priority = 'WARM_PROPOSAL';
                $badgeColor = '#d97706';
                $badgeBg = '#fef3c7';
                $actionLabel = 'Send Proposal';
            } elseif ($r['interest_status'] === 'callback_requested') {
                $priority = 'CALLBACK';
                $badgeColor = '#7c3aed';
                $badgeBg = '#ede9fe';
                $actionLabel = 'Call Back';
            }

            return [
                'call_id'                  => (int) $r['call_id'],
                'lead_id'                  => (int) $r['lead_id'],
                'contact_name'             => $r['contact_name'],
                'phone'                    => $r['phone'],
                'organization'             => $r['organization'] ?: '—',
                'designation'              => $r['designation'] ?: '—',
                'sector'                   => $r['sector'] ?: 'General',
                'priority'                 => $priority,
                'action_label'             => $actionLabel,
                'badge_color'              => $badgeColor,
                'badge_bg'                 => $badgeBg,
                'official_email'           => $officialEmail ?: null,
                'existing_workflow_mode'   => $workflowMode ?: null,
                'existing_software_name'   => $existingSoftware ?: null,
                'proposal_requested'       => $proposalRequested ?: null,
                'proposal_channel'         => $proposalChannel ?: null,
                'whatsapp_consent'         => $whatsappConsent ?: null,
                'referred_decision_maker'  => $referredDecisionMaker ?: null,
                'it_head_call_date'        => $r['it_head_call_date'],
                'it_head_call_time'        => $r['it_head_call_time'],
                'it_head_call_raw'         => $r['it_head_call_raw'],
                'summary'                  => $r['summary'] ?: 'No summary recorded.',
                'interest_reason'          => $r['interest_reason'],
                'duration_sec'             => (int) $r['duration_sec'],
                'recording_url'            => $r['recording_url'],
                'created_at'               => $r['created_at'],
                'agent_name'               => $r['agent_name'] ?: 'Voice Assistant',
            ];
        }, $rows);

        return $this->respond([
            'success' => true,
            'tab'     => $tab,
            'counts'  => [
                'total'     => $totalRows,
                'hot'       => $hotCount,
                'proposals' => $proposalCount,
                'callbacks' => $callbackCount,
            ],
            'pagination' => [
                'current_page' => $page,
                'per_page'     => $limit,
                'total_items'  => $totalRows,
                'total_pages'  => max(1, (int) ceil($totalRows / $limit)),
            ],
            'data' => $formatted,
        ]);
    }

    /**
     * 3. Objection & Rejection Intelligence (Smart Grouping)
     */
    public function objections()
    {
        $this->guard();
        $db = $this->db();

        $selectedBucket = trim((string)($this->request->getGet('bucket') ?? 'all'));
        $search = trim((string)($this->request->getGet('search') ?? ''));
        $sector = trim((string)($this->request->getGet('sector') ?? ''));
        $page = max(1, (int)($this->request->getGet('page') ?? 1));
        $limit = max(5, min(200, (int)($this->request->getGet('limit') ?? 20)));
        $offset = ($page - 1) * $limit;

        // Fetch all rejected / hesitated calls (interest_status = 'not_interested' or 'maybe')
        $sql = "SELECT 
                c.id as call_id,
                c.lead_id,
                c.interest_status,
                c.interest_reason,
                c.summary,
                c.duration_sec,
                c.recording_url,
                c.analysis_json,
                c.created_at,
                l.contact_name,
                l.phone,
                l.organization,
                l.designation,
                l.sector
            FROM pitch_calls c
            JOIN pitch_leads l ON l.id = c.lead_id
            WHERE c.interest_status IN ('not_interested', 'maybe')
               OR (c.call_status = 'completed' AND (c.interest_status IS NULL OR c.interest_status = 'unknown') AND c.duration_sec > 15)";

        if ($sector !== '') {
            $escapedSector = $db->escape($sector);
            $sql .= " AND l.sector = {$escapedSector}";
        }

        $allRows = $db->query($sql . " ORDER BY c.id DESC")->getResultArray();

        // Batch load extracted answers for all calls
        $callIds = array_column($allRows, 'call_id');
        $answersByCall = [];
        if (!empty($callIds)) {
            $ansRows = $db->table('pitch_call_answers')->whereIn('call_id', $callIds)->get()->getResultArray();
            foreach ($ansRows as $ar) {
                $answersByCall[$ar['call_id']][] = $ar;
            }
        }

        // Categorize each call into one of 6 normalized objection buckets
        $bucketCounts = [
            'cost_budget'        => 0,
            'existing_software'  => 0,
            'authority_mismatch' => 0,
            'busy_timing'        => 0,
            'direct_refusal'     => 0,
            'other_unclear'      => 0,
        ];

        $classifiedCalls = [];

        foreach ($allRows as $r) {
            $reason = strtolower($r['interest_reason'] ?? '');
            $summary = strtolower($r['summary'] ?? '');
            $combined = $reason . ' ' . $summary;

            $answers = $answersByCall[$r['call_id']] ?? [];
            $extractedObjCat = '';
            $existingSoftware = '';
            $workflowMode = '';
            $referredDecisionMaker = '';

            foreach ($answers as $a) {
                $k = strtolower(trim($a['question_key'] ?? ''));
                $v = trim($a['response_value'] ?? '');
                if ($v === '') continue;
                if ($k === 'objection_category') $extractedObjCat = strtolower($v);
                if ($k === 'existing_software_name') $existingSoftware = $v;
                if ($k === 'existing_workflow_mode') $workflowMode = $v;
                if ($k === 'referred_decision_maker') $referredDecisionMaker = $v;
            }

            if (!empty($r['analysis_json'])) {
                $decoded = json_decode($r['analysis_json'], true);
                if (is_array($decoded)) {
                    if ($extractedObjCat === '') $extractedObjCat = strtolower($decoded['objection_category'] ?? '');
                    if ($existingSoftware === '') $existingSoftware = $decoded['existing_software_name'] ?? '';
                    if ($workflowMode === '') $workflowMode = $decoded['existing_workflow_mode'] ?? '';
                    if ($referredDecisionMaker === '') $referredDecisionMaker = $decoded['referred_decision_maker'] ?? '';
                }
            }

            $catKey = 'other_unclear';
            $catTitle = 'Other / Unstated (अन्य कारण)';
            $badgeColor = '#64748b';

            // Check if Bolna AI explicitly extracted an objection category
            if ($extractedObjCat === 'cost_budget') {
                $catKey = 'cost_budget';
                $catTitle = 'Cost & Budget (लागत व बजट की चिंता)';
                $badgeColor = '#ef4444';
            } elseif ($extractedObjCat === 'existing_software') {
                $catKey = 'existing_software';
                $catTitle = 'Existing Software (पहले से सिस्टम मौजूद)';
                $badgeColor = '#3b82f6';
            } elseif ($extractedObjCat === 'not_decision_maker' || $extractedObjCat === 'authority_mismatch') {
                $catKey = 'authority_mismatch';
                $catTitle = 'Authority Mismatch (निर्णयकर्ता नहीं / कलीग)';
                $badgeColor = '#f59e0b';
            } elseif ($extractedObjCat === 'busy_timing') {
                $catKey = 'busy_timing';
                $catTitle = 'Busy & Bad Timing (व्यस्त / गलत समय)';
                $badgeColor = '#8b5cf6';
            } elseif ($extractedObjCat === 'direct_refusal') {
                $catKey = 'direct_refusal';
                $catTitle = 'Direct Refusal (सीधा इनकार / ज़रूरत नहीं)';
                $badgeColor = '#dc2626';
            } else {
                // Fallback to text matching
                if (preg_match('/(cost|expensive|budget|charges|price|pricing|commercial|quote|महंगा|पैसा|पैसे|खर्च|लागत)/i', $combined)) {
                    $catKey = 'cost_budget';
                    $catTitle = 'Cost & Budget (लागत व बजट की चिंता)';
                    $badgeColor = '#ef4444';
                } elseif (preg_match('/(already|existing|software|vendor|system|erp|portal|in-house|सॉफ्टवेयर|सिस्टम|काम चल रहा)/i', $combined)) {
                    $catKey = 'existing_software';
                    $catTitle = 'Existing Software (पहले से सिस्टम मौजूद)';
                    $badgeColor = '#3b82f6';
                } elseif (preg_match('/(not decision|authority|director|higher authority|colleague|wrong person|wrong number|कलीग|साहब|अधिकारी|head office|boss)/i', $combined)) {
                    $catKey = 'authority_mismatch';
                    $catTitle = 'Authority Mismatch (निर्णयकर्ता नहीं / कलीग)';
                    $badgeColor = '#f59e0b';
                } elseif (preg_match('/(busy|driving|meeting|later|call later|occupied|travel|व्यस्त|बाद में|समय नहीं)/i', $combined)) {
                    $catKey = 'busy_timing';
                    $catTitle = 'Busy & Bad Timing (व्यस्त / गलत समय)';
                    $badgeColor = '#8b5cf6';
                } elseif (preg_match('/(no need|not interested|refused|decline|मना|ज़रूरत नहीं|don\'t call|no requirement|not looking|reject)/i', $combined)) {
                    $catKey = 'direct_refusal';
                    $catTitle = 'Direct Refusal (सीधा इनकार / ज़रूरत नहीं)';
                    $badgeColor = '#dc2626';
                }
            }

            $bucketCounts[$catKey]++;

            $item = [
                'call_id'                  => (int) $r['call_id'],
                'lead_id'                  => (int) $r['lead_id'],
                'contact_name'             => $r['contact_name'],
                'phone'                    => $r['phone'],
                'organization'             => $r['organization'] ?: '—',
                'designation'              => $r['designation'] ?: '—',
                'sector'                   => $r['sector'] ?: 'General',
                'bucket_key'               => $catKey,
                'bucket_title'             => $catTitle,
                'badge_color'              => $badgeColor,
                'interest_reason'          => $r['interest_reason'] ?: 'Refused or hesitated without explicit reason.',
                'summary'                  => $r['summary'] ?: 'No summary available.',
                'existing_software_name'   => $existingSoftware ?: null,
                'existing_workflow_mode'   => $workflowMode ?: null,
                'referred_decision_maker'  => $referredDecisionMaker ?: null,
                'duration_sec'             => (int) $r['duration_sec'],
                'recording_url'            => $r['recording_url'],
                'created_at'               => $r['created_at'],
            ];

            // Filter by selected bucket
            if ($selectedBucket === 'all' || $selectedBucket === $catKey) {
                // Search filter
                if ($search === '' || stripos($item['contact_name'], $search) !== false || stripos($item['organization'], $search) !== false || stripos($item['phone'], $search) !== false || stripos($item['interest_reason'], $search) !== false) {
                    $classifiedCalls[] = $item;
                }
            }
        }

        $totalFiltered = count($classifiedCalls);
        $paginatedSlice = array_slice($classifiedCalls, $offset, $limit);

        $totalCategorized = array_sum($bucketCounts);

        $bucketsMeta = [
            [
                'key'         => 'cost_budget',
                'title'       => 'Cost & Budget Concern',
                'hindi_label' => 'लागत व बजट की चिंता ("महंगा है / बजट नहीं है")',
                'count'       => $bucketCounts['cost_budget'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['cost_budget'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#ef4444',
                'bg'          => '#fee2e2',
            ],
            [
                'key'         => 'existing_software',
                'title'       => 'Existing Software In-Place',
                'hindi_label' => 'पहले से सिस्टम मौजूद ("हमारे पास सॉफ्टवेयर है")',
                'count'       => $bucketCounts['existing_software'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['existing_software'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#2563eb',
                'bg'          => '#dbeafe',
            ],
            [
                'key'         => 'authority_mismatch',
                'title'       => 'Authority Mismatch',
                'hindi_label' => 'निर्णयकर्ता नहीं ("कलीग / साहब से बात करो")',
                'count'       => $bucketCounts['authority_mismatch'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['authority_mismatch'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#d97706',
                'bg'          => '#fef3c7',
            ],
            [
                'key'         => 'busy_timing',
                'title'       => 'Busy & Timing Constraint',
                'hindi_label' => 'व्यस्त / गलत समय ("मीटिंग में हूँ / बाद में कॉल करो")',
                'count'       => $bucketCounts['busy_timing'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['busy_timing'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#7c3aed',
                'bg'          => '#ede9fe',
            ],
            [
                'key'         => 'direct_refusal',
                'title'       => 'Direct Refusal / No Need',
                'hindi_label' => 'सीधा इनकार ("ज़रूरत नहीं है / मत कॉल करो")',
                'count'       => $bucketCounts['direct_refusal'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['direct_refusal'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#dc2626',
                'bg'          => '#fee2e2',
            ],
            [
                'key'         => 'other_unclear',
                'title'       => 'Other / Unclear Reason',
                'hindi_label' => 'अन्य या अस्पष्ट कारण ("कॉल ड्रॉप / अनसुना")',
                'count'       => $bucketCounts['other_unclear'],
                'percentage'  => $totalCategorized > 0 ? round(($bucketCounts['other_unclear'] * 100) / $totalCategorized, 1) : 0,
                'color'       => '#64748b',
                'bg'          => '#f1f5f9',
            ],
        ];

        return $this->respond([
            'success'          => true,
            'selected_bucket'  => $selectedBucket,
            'total_objections' => $totalCategorized,
            'buckets'          => $bucketsMeta,
            'pagination'       => [
                'current_page' => $page,
                'per_page'     => $limit,
                'total_items'  => $totalFiltered,
                'total_pages'  => max(1, (int) ceil($totalFiltered / $limit)),
            ],
            'data'             => $paginatedSlice,
        ]);
    }

    /**
     * 4. Number Health, Drop-off Heatmap & Spam/Fraud Monitor
     */
    public function telephonyHealth()
    {
        $this->guard();
        $db = $this->db();

        $totalCalls = (int) $db->query("SELECT COUNT(*) n FROM pitch_calls")->getRow()->n;

        // Last 100 calls answer rate velocity (Early spam detection)
        $last100Sql = "SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN call_status = 'completed' OR duration_sec >= 10 THEN 1 ELSE 0 END) as connected,
                SUM(CASE WHEN call_status IN ('busy', 'failed') THEN 1 ELSE 0 END) as busy_failed,
                SUM(CASE WHEN duration_sec > 0 AND duration_sec <= 5 THEN 1 ELSE 0 END) as instant_hangup
            FROM (SELECT call_status, duration_sec FROM pitch_calls ORDER BY id DESC LIMIT 100) t";
        $l100 = $db->query($last100Sql)->getRowArray();

        $l100Total = (int) ($l100['total'] ?? 0);
        $l100Conn  = (int) ($l100['connected'] ?? 0);
        $l100Busy  = (int) ($l100['busy_failed'] ?? 0);
        $l100Hangup= (int) ($l100['instant_hangup'] ?? 0);

        $l100ConnRate = $l100Total > 0 ? round(($l100Conn * 100) / $l100Total, 1) : 0;
        $l100BusyRate = $l100Total > 0 ? round(($l100Busy * 100) / $l100Total, 1) : 0;
        $l100HangupRate = $l100Total > 0 ? round(($l100Hangup * 100) / $l100Total, 1) : 0;

        // Spam Risk Classification Algorithm
        $riskLevel = 'SAFE';
        $riskColor = '#16a34a';
        $riskBg = '#dcfce7';
        $riskScore = 95; // Out of 100 (100 = perfect health, 0 = blocked)
        $alertMessage = 'Calling number health is optimal. Answer rate and carrier connection velocity are normal.';
        $recommendation = 'Safe to continue active outbound campaign dialing.';

        if ($l100Total >= 20) {
            if ($l100ConnRate < 10.0 || $l100BusyRate > 55.0) {
                $riskLevel = 'CRITICAL_SPAM_RISK';
                $riskColor = '#dc2626';
                $riskBg = '#fee2e2';
                $riskScore = 20;
                $alertMessage = '⚠️ CRITICAL ALERT: Recent answer rate dropped drastically to ' . $l100ConnRate . '% with ' . $l100BusyRate . '% busy/failed. Telecom operators or Truecaller have likely flagged this number as Spam/Fraud.';
                $recommendation = 'IMMEDIATE ACTION: Rotate your calling DID number in Bolna settings or pause this caller ID for 24-48 hours to prevent total carrier blocking.';
            } elseif ($l100ConnRate < 20.0 || $l100BusyRate > 40.0 || $l100HangupRate > 30.0) {
                $riskLevel = 'CAUTION_WARNING';
                $riskColor = '#d97706';
                $riskBg = '#fef3c7';
                $riskScore = 55;
                $alertMessage = '⚠️ CAUTION: Pickup rate is below normal (' . $l100ConnRate . '%) with high early drop-offs. Number may be gaining negative caller reputation.';
                $recommendation = 'ADVISORY: Reduce concurrent calling speed and check your Truecaller caller ID name.';
            }
        }

        // Call Drop-off Seconds Heatmap
        $heatmapSql = "SELECT 
                SUM(CASE WHEN duration_sec > 0 AND duration_sec <= 5 THEN 1 ELSE 0 END) as bracket_0_5,
                SUM(CASE WHEN duration_sec > 5 AND duration_sec <= 15 THEN 1 ELSE 0 END) as bracket_5_15,
                SUM(CASE WHEN duration_sec > 15 AND duration_sec <= 30 THEN 1 ELSE 0 END) as bracket_15_30,
                SUM(CASE WHEN duration_sec > 30 AND duration_sec <= 60 THEN 1 ELSE 0 END) as bracket_30_60,
                SUM(CASE WHEN duration_sec > 60 AND duration_sec <= 120 THEN 1 ELSE 0 END) as bracket_60_120,
                SUM(CASE WHEN duration_sec > 120 THEN 1 ELSE 0 END) as bracket_120_plus
            FROM pitch_calls
            WHERE duration_sec > 0";
        $hm = $db->query($heatmapSql)->getRowArray();

        $dropoffHeatmap = [
            [
                'range'        => '0 – 5 sec',
                'stage_label'  => 'Instant Hangup / Truecaller Reject',
                'hindi_meaning'=> 'फोन उठते ही कटना (साइलेंस या स्पैम वॉर्निंग)',
                'count'        => (int) ($hm['bracket_0_5'] ?? 0),
                'color'        => '#ef4444',
            ],
            [
                'range'        => '5 – 15 sec',
                'stage_label'  => 'Introduction Stage Drop',
                'hindi_meaning'=> 'कंपनी व 2 मिनट की अनुमति के समय कटना',
                'count'        => (int) ($hm['bracket_5_15'] ?? 0),
                'color'        => '#f97316',
            ],
            [
                'range'        => '15 – 30 sec',
                'stage_label'  => 'Problem Identification Stage',
                'hindi_meaning'=> 'सेक्टर की ऑपरेशनल चुनौती बताते समय कटना',
                'count'        => (int) ($hm['bracket_15_30'] ?? 0),
                'color'        => '#f59e0b',
            ],
            [
                'range'        => '30 – 60 sec',
                'stage_label'  => 'Interactive Discovery Stage',
                'hindi_meaning'=> 'मैन्युअल या सॉफ़्टवेयर के सवाल पर कटना',
                'count'        => (int) ($hm['bracket_30_60'] ?? 0),
                'color'        => '#3b82f6',
            ],
            [
                'range'        => '60 – 120 sec',
                'stage_label'  => 'Solutions & Meeting Pitch',
                'hindi_meaning'=> 'सॉफ़्टवेयर सोल्यूशन व मीटिंग प्रस्ताव स्टेज',
                'count'        => (int) ($hm['bracket_60_120'] ?? 0),
                'color'        => '#06b6d4',
            ],
            [
                'range'        => '> 120 sec',
                'stage_label'  => 'Deep Consultation & Closure',
                'hindi_meaning'=> 'विस्तृत बातचीत व सफल मीटिंग/प्रपोजल क्लोजिंग',
                'count'        => (int) ($hm['bracket_120_plus'] ?? 0),
                'color'        => '#10b981',
            ],
        ];

        // Telecom Call Status Breakdown
        $statusSql = "SELECT call_status, COUNT(*) as cnt FROM pitch_calls GROUP BY call_status";
        $stRows = $db->query($statusSql)->getResultArray();

        $statusBreakdown = [];
        foreach ($stRows as $sr) {
            $statusBreakdown[$sr['call_status']] = (int) $sr['cnt'];
        }

        // Active Bolna Outbound Accounts / Caller IDs
        $accounts = [];
        try {
            $accounts = $db->table('pitch_bolna_accounts')->where('is_active', 1)->get()->getResultArray();
        } catch (\Throwable $e) {}

        return $this->respond([
            'success' => true,
            'summary' => [
                'total_calls'        => $totalCalls,
                'recent_100_total'   => $l100Total,
                'recent_100_connect' => $l100ConnRate,
                'recent_100_busy'    => $l100BusyRate,
                'recent_100_hangup'  => $l100HangupRate,
                'risk_level'         => $riskLevel,
                'risk_score'         => $riskScore,
                'risk_color'         => $riskColor,
                'risk_bg'            => $riskBg,
                'alert_message'      => $alertMessage,
                'recommendation'     => $recommendation,
            ],
            'dropoff_heatmap'   => $dropoffHeatmap,
            'status_breakdown'  => $statusBreakdown,
            'accounts_monitored'=> count($accounts),
        ]);
    }

    /**
     * 5. Funnel Drilldown — returns list of calls for a specific workflow/channel/outcome type
     *    GET /api/reports/funnel-drilldown?type=all|manual|hybrid|automated|meetings|callback_or_mail
     */
    public function funnelDrilldown()
    {
        $this->guard();
        $db   = $this->db();
        $type = trim((string) ($this->request->getGet('type') ?? 'all'));
        if ($type === '' || $type === 'undefined') $type = 'all';

        $condJoin = "FROM pitch_calls c LEFT JOIN pitch_call_answers a ON a.call_id = c.id LEFT JOIN pitch_leads l ON l.id = c.lead_id";
        switch ($type) {
            case 'manual':
                $cond = "WHERE (
                    (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%manual%' OR a.response_value = '100%_manual'))
                    OR (a.question_key LIKE '%process%' AND a.response_value LIKE '%manual%')
                    OR (a.question_key LIKE '%challenges%' AND a.response_value LIKE '%manual%')
                    OR c.summary LIKE '%manual%'
                    OR c.summary LIKE '%register%'
                )";
                break;
            case 'hybrid':
                $cond = "WHERE (
                    (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%hybrid%' OR a.response_value = 'hybrid_partial'))
                    OR (a.question_key LIKE '%process%' AND a.response_value LIKE '%hybrid%')
                    OR c.summary LIKE '%hybrid%'
                    OR c.summary LIKE '%excel%'
                    OR c.summary LIKE '%spreadsheet%'
                )";
                break;
            case 'automated':
                $cond = "WHERE (
                    (a.question_key LIKE '%workflow%' AND (a.response_value LIKE '%automated%' OR a.response_value = 'fully_automated'))
                    OR (a.question_key LIKE '%software%' AND a.response_value != '' AND a.response_value NOT LIKE '%none%' AND a.response_value NOT LIKE '%not%')
                    OR (a.question_key LIKE '%process%' AND (a.response_value LIKE '%software%' OR a.response_value LIKE '%erp%' OR a.response_value LIKE '%portal%'))
                    OR c.summary LIKE '%software%'
                    OR c.summary LIKE '%erp%'
                    OR c.summary LIKE '%portal%'
                )";
                break;
            case 'meetings':
                $cond = "WHERE (c.it_head_call_agreed = 1 OR c.it_head_call_date IS NOT NULL)";
                break;
            case 'callback_or_mail':
            case 'email':
            case 'whatsapp':
                $cond = "WHERE (c.it_head_call_agreed != 1 OR c.it_head_call_agreed IS NULL)
                  AND c.it_head_call_date IS NULL
                  AND (
                      c.interest_status = 'callback_requested'
                      OR c.interest_reason LIKE '%call back%'
                      OR c.summary LIKE '%call back%'
                      OR c.interest_reason LIKE '%mail%'
                      OR c.interest_reason LIKE '%proposal%'
                      OR c.summary LIKE '%mail%'
                      OR c.summary LIKE '%proposal%'
                      OR (a.question_key LIKE '%email%' AND a.response_value != '' AND a.response_value NOT LIKE '%not%')
                      OR (a.question_key LIKE '%callback%' AND a.response_value != '' AND a.response_value NOT LIKE '%not%')
                      OR (a.question_key LIKE '%proposal%' AND a.response_value = 'Yes')
                  )";
                break;
            case 'all':
            default:
                $cond = "WHERE (
                    (a.question_key LIKE '%workflow%' AND a.response_value != '')
                    OR (a.question_key LIKE '%software%' AND a.response_value != '')
                    OR (a.question_key LIKE '%process%' AND a.response_value != '')
                    OR c.it_head_call_agreed = 1
                    OR c.it_head_call_date IS NOT NULL
                    OR c.interest_status IN ('interested', 'maybe', 'callback_requested')
                    OR c.summary LIKE '%manual%'
                    OR c.summary LIKE '%software%'
                    OR c.summary LIKE '%erp%'
                    OR c.summary LIKE '%mail%'
                    OR c.summary LIKE '%call back%'
                )";
                break;
        }

        $sql = "SELECT DISTINCT
                c.id as call_id,
                c.interest_status,
                c.call_status,
                c.duration_sec,
                c.summary,
                c.interest_reason,
                c.it_head_call_agreed,
                c.it_head_name,
                c.it_head_phone,
                c.it_head_call_date,
                c.it_head_call_time,
                c.it_head_call_raw,
                c.recording_url,
                c.analysis_json,
                c.created_at,
                l.contact_name,
                l.phone,
                l.organization,
                l.designation,
                l.sector
            {$condJoin}
            {$cond}
            ORDER BY c.id DESC
            LIMIT 250";

        $rows = $db->query($sql)->getResultArray();

        // Enrich with extracted answers for each call
        $callIds = array_column($rows, 'call_id');
        $answersByCall = [];
        if (!empty($callIds)) {
            $ansRows = $db->table('pitch_call_answers')
                ->whereIn('call_id', $callIds)
                ->get()
                ->getResultArray();
            foreach ($ansRows as $ar) {
                $answersByCall[$ar['call_id']][] = $ar;
            }
        }

        $enriched = array_map(function ($r) use ($answersByCall) {
            $answers = $answersByCall[$r['call_id']] ?? [];
            $softwareName = '';
            $workflowMode = '';
            $currentProcess = '';
            $challenges = '';
            $email = '';
            $whatsappConsent = '';
            $callbackTime = '';
            $meetingAgreed = ((int)($r['it_head_call_agreed'] ?? 0) === 1 || !empty($r['it_head_call_date']));

            foreach ($answers as $a) {
                $k = strtolower(trim($a['question_key'] ?? ''));
                $v = trim($a['response_value'] ?? '');
                if ($v === '') continue;

                if (str_contains($k, 'existing software') || str_contains($k, 'software name')) {
                    if ($softwareName === '' && !str_starts_with(strtolower($v), 'none') && !str_starts_with(strtolower($v), 'not')) {
                        $softwareName = $v;
                    }
                }
                if (str_contains($k, 'workflow mode') || str_contains($k, 'workflow')) {
                    if ($workflowMode === '') $workflowMode = $v;
                }
                if (str_contains($k, 'current process') || str_contains($k, 'process')) {
                    if ($currentProcess === '') $currentProcess = $v;
                }
                if (str_contains($k, 'challenges') || str_contains($k, 'pain point')) {
                    if ($challenges === '') $challenges = $v;
                }
                if (str_contains($k, 'email') || str_contains($k, 'mail')) {
                    if ($email === '' && (str_contains($v, '@') || !str_starts_with(strtolower($v), 'not'))) {
                        $email = $v;
                    }
                }
                if (str_contains($k, 'whatsapp')) {
                    if ($whatsappConsent === '') $whatsappConsent = $v;
                }
                if (str_contains($k, 'callback') && (str_contains($k, 'time') || str_contains($k, 'day'))) {
                    if ($callbackTime === '') $callbackTime = $v;
                }
            }

            // Fallbacks from analysis_json
            if (!empty($r['analysis_json'])) {
                $aj = json_decode($r['analysis_json'], true);
                if (is_array($aj)) {
                    if ($softwareName === '') $softwareName = $aj['existing_software_name'] ?? $aj['software_name'] ?? '';
                    if ($workflowMode === '') $workflowMode = $aj['existing_workflow_mode'] ?? '';
                    if ($email === '') $email = $aj['official_email'] ?? $aj['email'] ?? '';
                }
            }

            // Fallback from summary
            if ($email === '' && !empty($r['summary'])) {
                if (preg_match('/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/', $r['summary'], $m)) {
                    $email = $m[0];
                }
            }

            // Detect software name mention in summary if not explicitly answered
            if ($softwareName === '' && !empty($r['summary'])) {
                if (preg_match('/(?:using|existing|has|implemented|uses|software named|software called|system named)\s+([A-Za-z0-9\s\-_]{3,25}(?:software|portal|erp|system|app))/i', $r['summary'], $m)) {
                    $softwareName = trim($m[1]);
                } elseif (stripos($r['summary'], 'pension software') !== false) {
                    $softwareName = 'Pension Management Software';
                } elseif (stripos($r['summary'], 'panchayat gateway') !== false) {
                    $softwareName = 'Panchayat Gateway Portal';
                } elseif (stripos($r['summary'], 'existing system') !== false || stripos($r['summary'], 'existing software') !== false) {
                    $softwareName = 'Existing In-house System';
                }
            }

            // Determine tag category
            $tag = 'general';
            if ($meetingAgreed) {
                $tag = 'meeting';
            } elseif (
                $r['interest_status'] === 'callback_requested' ||
                stripos($r['interest_reason'] ?? '', 'call back') !== false ||
                stripos($r['summary'] ?? '', 'call back') !== false ||
                stripos($r['interest_reason'] ?? '', 'mail') !== false ||
                stripos($r['interest_reason'] ?? '', 'proposal') !== false ||
                stripos($r['summary'] ?? '', 'mail') !== false ||
                stripos($r['summary'] ?? '', 'proposal') !== false ||
                !empty($email) || !empty($callbackTime)
            ) {
                $tag = 'callback_or_mail';
            } elseif (
                str_contains(strtolower($workflowMode), 'manual') ||
                stripos($currentProcess, 'manual') !== false ||
                stripos($r['summary'] ?? '', 'manual') !== false ||
                stripos($r['summary'] ?? '', 'register') !== false
            ) {
                $tag = 'manual';
            } elseif (
                str_contains(strtolower($workflowMode), 'hybrid') ||
                stripos($r['summary'] ?? '', 'hybrid') !== false ||
                stripos($r['summary'] ?? '', 'excel') !== false
            ) {
                $tag = 'hybrid';
            } elseif (
                str_contains(strtolower($workflowMode), 'automated') ||
                !empty($softwareName) ||
                stripos($r['summary'] ?? '', 'software') !== false ||
                stripos($r['summary'] ?? '', 'portal') !== false ||
                stripos($r['summary'] ?? '', 'erp') !== false
            ) {
                $tag = 'automated';
            }

            return [
                'call_id'              => (int) $r['call_id'],
                'contact_name'         => $r['contact_name'] ?: '—',
                'phone'                => $r['phone'],
                'organization'         => $r['organization'] ?: '—',
                'designation'          => $r['designation'] ?: '—',
                'sector'               => $r['sector'] ?: 'General',
                'interest_status'      => $r['interest_status'] ?: 'unknown',
                'call_status'          => $r['call_status'],
                'duration_sec'         => (int) ($r['duration_sec'] ?? 0),
                'summary'              => $r['summary'],
                'interest_reason'      => $r['interest_reason'],
                'existing_software'    => $softwareName ?: null,
                'workflow_mode'        => $workflowMode ?: null,
                'current_process'      => $currentProcess ?: null,
                'challenges'           => $challenges ?: null,
                'official_email'       => $email ?: null,
                'whatsapp_consent'     => $whatsappConsent ?: null,
                'callback_time'        => $callbackTime ?: null,
                'meeting_agreed'       => $meetingAgreed,
                'meeting_date'         => $r['it_head_call_date'] ?: null,
                'meeting_time'         => $r['it_head_call_time'] ?: null,
                'it_head_name'         => $r['it_head_name'] ?: null,
                'it_head_phone'        => $r['it_head_phone'] ?: null,
                'category_tag'         => $tag,
                'created_at'           => $r['created_at'],
            ];
        }, $rows);

        return $this->respond([
            'success' => true,
            'type'    => $type,
            'count'   => count($enriched),
            'data'    => $enriched,
        ]);
    }
}

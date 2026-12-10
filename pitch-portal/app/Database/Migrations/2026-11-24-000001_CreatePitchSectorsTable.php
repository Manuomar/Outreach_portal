<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreatePitchSectorsTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'INT',
                'auto_increment' => true,
            ],
            'name' => [
                'type'       => 'VARCHAR',
                'constraint' => 120,
            ],
            'code' => [
                'type'       => 'VARCHAR',
                'constraint' => 60,
                'null'       => true,
            ],
            'description' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'core_solutions' => [
                'type' => 'TEXT',
                'null' => true,
            ],
            'sort_order' => [
                'type'       => 'INT',
                'default'    => 0,
            ],
            'is_active' => [
                'type'       => 'TINYINT',
                'constraint' => 1,
                'default'    => 1,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);
        $this->forge->createTable('pitch_sectors', true);

        // Pre-seed standard common government sectors
        $db = \Config\Database::connect();
        $now = date('Y-m-d H:i:s');

        $initialSectors = [
            [
                'name'           => 'Panchayati Raj & Rural Development',
                'code'           => 'panchayati_raj',
                'description'    => 'Gram Panchayats, Blocks, 15th Finance Commission & State Finance Grants Monitoring',
                'core_solutions' => "1. Real-time centralized voucher & payment monitoring (Panchayat Gateway)\n2. AI OCR digitization of physical vouchers & bills\n3. Mobile live face & GPS attendance for Gram Sachivs & field staff",
                'sort_order'     => 1,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Technical Education & Skill Development',
                'code'           => 'technical_education',
                'description'    => 'Govt & Private ITI institutions, Polytechnics & Skill Development Missions',
                'core_solutions' => "1. Practical & CBT exam monitoring & marks verification (CCIMS)\n2. Mobile biometric face attendance for instructors & students\n3. Digital workflow for admissions & institutional approvals",
                'sort_order'     => 2,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Municipal Corporation & Urban Local Bodies',
                'code'           => 'urban_local_bodies',
                'description'    => 'Municipal Corporations (Nagar Nigam), Municipalities (Nagar Palika / Nagar Panchayat)',
                'core_solutions' => "1. Property tax, trade license & e-Nagar services workflow automation\n2. Live GPS & face attendance for sanitation staff & field inspectors\n3. Real-time visual monitoring dashboard for citizen complaints & projects",
                'sort_order'     => 3,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Traffic Police & Transport Department',
                'code'           => 'traffic_transport',
                'description'    => 'Traffic Police Headquarters, RTO offices & State Transport Department',
                'core_solutions' => "1. E-rickshaw route allocation & QR-based automated verification system\n2. Live GPS location tracking for on-duty traffic personnel & inspection squads\n3. AI OCR digitization of legacy paper challans & vehicle registry records",
                'sort_order'     => 4,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Health & Medical Services',
                'code'           => 'health_medical',
                'description'    => 'Health & Family Welfare, Govt Hospitals, CMO Offices & Field Health Missions',
                'core_solutions' => "1. RBSK field screening & real-time patient health program tracking\n2. Live mobile face attendance for ASHA workers, ANMs & hospital staff\n3. AI OCR automation for medical reimbursement claims & bill audit",
                'sort_order'     => 5,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Finance, Treasury & Accounts',
                'code'           => 'finance_accounts',
                'description'    => 'Directorate of Treasuries, State Accounts, Budgeting & Audit Wings',
                'core_solutions' => "1. Real-time visual monitoring of budget expenditures & central scheme grants\n2. Automated verification of GST and TDS compliance on vendor invoices\n3. Digital bill clearance workflow & tamper-evident audit trails",
                'sort_order'     => 6,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Revenue & Land Records',
                'code'           => 'revenue_land',
                'description'    => 'District Collectorates, Tehsils, Land Consolidation (Chakbandi) & Land Records',
                'core_solutions' => "1. AI OCR digitization & search for old land records, maps & khatauni\n2. Geofenced mobile attendance for Lekhpals & field revenue staff\n3. Real-time pendency tracking for land mutation & revenue court cases",
                'sort_order'     => 7,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Law, Judiciary & Legal Cells',
                'code'           => 'legal_judiciary',
                'description'    => 'High courts, district courts, tribunals & government legal cells',
                'core_solutions' => "1. e-Court case lifecycle tracking & automated causelists\n2. AI legal document scrutiny & petition classification\n3. Notice & compliance tracking dashboard",
                'sort_order'     => 8,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Town Planning, Housing & Development Authorities',
                'code'           => 'town_planning_housing',
                'description'    => 'Development authorities, housing boards, smart cities & town planning wings',
                'core_solutions' => "1. Online building plan approval & automated DCR checking\n2. GIS map integration & land-use compliance\n3. Architect & citizen digital workflow portal",
                'sort_order'     => 9,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Commercial Enterprises & Corporate Accounts',
                'code'           => 'corporate_commercial',
                'description'    => 'Private enterprises, vendors, contractors & commercial trading firms',
                'core_solutions' => "1. Smart automated billing, invoicing & e-way bill generation\n2. GSTR-1 / 3B & TDS automated compliance calculation\n3. AI invoice OCR digitization & expense reconciliation",
                'sort_order'     => 10,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Field Operations, Agriculture & Forest',
                'code'           => 'field_ops_agriculture',
                'description'    => 'Agriculture, forest, PWD, irrigation & mobile field staff teams',
                'core_solutions' => "1. Mobile live face & GPS geo-fenced attendance\n2. Field inspection reporting & geotagged photo capture\n3. Real-time field staff movement & activity dashboard",
                'sort_order'     => 11,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Other / Autonomous Bodies',
                'code'           => 'other_general',
                'description'    => 'State PSUs, Development Authorities, Boards & Autonomous Government Bodies',
                'core_solutions' => "1. Core workflow automation & file tracking\n2. Mobile biometric face & GPS attendance\n3. AI OCR document & records digitization",
                'sort_order'     => 12,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
            [
                'name'           => 'Insurance & Claims Processing',
                'code'           => 'insurance_claims',
                'description'    => 'Insurance Companies, TPAs, Claim Settlement Agencies, Brokers & Surveyors',
                'core_solutions' => "1. AI OCR claim document & medical bill digitization\n2. Automated duplicate & fraud bill detection\n3. Integrated claim approval & surveyor tracking",
                'sort_order'     => 13,
                'is_active'      => 1,
                'created_at'     => $now,
                'updated_at'     => $now,
            ],
        ];

        try {
            foreach ($initialSectors as $sec) {
                $exists = $db->table('pitch_sectors')->where('name', $sec['name'])->countAllResults();
                if ($exists === 0) {
                    $db->table('pitch_sectors')->insert($sec);
                }
            }
        } catch (\Throwable $e) {
            // Ignore if already seeded
        }
    }

    public function down()
    {
        $this->forge->dropTable('pitch_sectors', true);
    }
}

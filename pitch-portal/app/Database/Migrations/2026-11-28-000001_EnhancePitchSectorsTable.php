<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class EnhancePitchSectorsTable extends Migration
{
    public function up()
    {
        $db = \Config\Database::connect();

        // 1. Add new columns if they do not exist
        $fieldsToAdd = [];
        if (!$db->fieldExists('department_type', 'pitch_sectors')) {
            $fieldsToAdd['department_type'] = [
                'type'       => 'VARCHAR',
                'constraint' => 100,
                'default'    => 'Private & Enterprise',
                'after'      => 'code',
            ];
        }
        if (!$db->fieldExists('keywords', 'pitch_sectors')) {
            $fieldsToAdd['keywords'] = [
                'type'  => 'TEXT',
                'null'  => true,
                'after' => 'core_solutions',
            ];
        }
        if (!$db->fieldExists('typical_software_modules', 'pitch_sectors')) {
            $fieldsToAdd['typical_software_modules'] = [
                'type'  => 'TEXT',
                'null'  => true,
                'after' => 'keywords',
            ];
        }

        if (!empty($fieldsToAdd)) {
            $this->forge->addColumn('pitch_sectors', $fieldsToAdd);
        }

        $now = date('Y-m-d H:i:s');

        // 2. Update existing sectors with rich department_type, keywords, and typical_software_modules
        $existingUpdates = [
            'panchayati_raj' => [
                'department_type'          => 'Government & Rural Local Bodies',
                'keywords'                 => 'Panchayat vouchers, 15th finance commission, Gram Sachiv attendance, physical voucher audit, grant utilization, GPDP work monitoring',
                'typical_software_modules' => 'Panchayat Gateway Voucher Audit, Mobile Face Biometric & GPS Attendance, Scheme Expenditure Analytics',
            ],
            'technical_education' => [
                'department_type'          => 'Technical Education & Skill Development',
                'keywords'                 => 'ITI polytechnic student enrollment, exam practical marks, teacher biometric attendance, course fees, lab equipment register',
                'typical_software_modules' => 'Institutional Student & Marks ERP, Mobile Face Biometric Attendance, CBT Examination System',
            ],
            'urban_local_bodies' => [
                'department_type'          => 'Municipal & Urban Governance',
                'keywords'                 => 'Property tax assessment, trade license, sanitation worker attendance, garbage collection routes, citizen complaints, civic tenders',
                'typical_software_modules' => 'Urban Civic Services Portal, Sanitation Staff Live GPS & Face Attendance, Citizen Grievance Redressal System',
            ],
            'traffic_transport' => [
                'department_type'          => 'Transport & Traffic Enforcement',
                'keywords'                 => 'E-rickshaw route allocation, QR code vehicle verification, traffic police duty tracking, old paper challans OCR, vehicle registry',
                'typical_software_modules' => 'QR Vehicle Inspection App, On-duty Police GPS Location Tracker, Legacy Challan AI OCR Digitizer',
            ],
            'health_medical' => [
                'department_type'          => 'Healthcare & Clinical Services',
                'keywords'                 => 'patient registration, OPD IPD records, doctor consultation schedules, medical records digitization, billing and insurance TPA documentation, lab report OCR, medicine pharmacy stock, staff nurse biometric attendance',
                'typical_software_modules' => 'Hospital Management System (HMS), Patient Registration & Queue App, AI Lab Report OCR Digitization, Pharmacy & Bed Inventory, Staff Biometric Attendance',
            ],
            'finance_accounts' => [
                'department_type'          => 'Finance, Accounts & Audit',
                'keywords'                 => 'Vendor bill processing, GST GSTR-1 3B reconciliation, TDS deduction, treasury token queue, budget ledger, physical bill verification',
                'typical_software_modules' => 'Automated Invoice AI OCR Reader, GST & TDS Compliance Engine, Centralized Treasury & Expenditure Portal',
            ],
            'revenue_land' => [
                'department_type'          => 'Revenue & Land Administration',
                'keywords'                 => 'Land registry records, khatauni search, lekpal patwari field attendance, mutation pendency, revenue court hearings, land disputes',
                'typical_software_modules' => 'Legacy Land Record OCR Archive, Field Revenue Mobile GPS Attendance, Mutation & Court Case Tracker',
            ],
            'legal_judiciary' => [
                'department_type'          => 'Legal, Courts & Compliance',
                'keywords'                 => 'Court hearing dates calendar, causelist alerts, legal notices, petition scrutiny, court judgment search, law firm client billing',
                'typical_software_modules' => 'Legal Case Lifecycle Manager, Automated Causelist & WhatsApp Alert Portal, Legal Document AI Search Engine',
            ],
            'town_planning_housing' => [
                'department_type'          => 'Urban Planning & Housing Boards',
                'keywords'                 => 'Building map approvals, DCR scrutiny, architect portal, plot allotment, encroachment tracking, site inspection photos',
                'typical_software_modules' => 'Online Building Plan Scrutiny System, GIS Plot Allotment Dashboard, Site Inspection Mobile App',
            ],
            'corporate_commercial' => [
                'department_type'          => 'Corporate & Commercial MSMEs',
                'keywords'                 => 'Purchase invoice OCR, vendor payment reconciliation, automated GST calculation, customer ledger dues WhatsApp alerts, multi-branch employee attendance',
                'typical_software_modules' => 'Intelligent Invoice AI OCR Reader, Customer Ledger & Payment Alert Portal, Multi-branch Biometric HRMS',
            ],
            'field_ops_agriculture' => [
                'department_type'          => 'Field Operations & Agriculture',
                'keywords'                 => 'Field worker GPS tracking, geotagged crop survey photos, daily inspection logs, mobile muster roll, field travel claims',
                'typical_software_modules' => 'Field Staff GPS Route Tracker, Mobile Survey & Photo App, Automated Travel Expense Reconciliation',
            ],
            'other_general' => [
                'department_type'          => 'Autonomous Bodies & PSUs',
                'keywords'                 => 'Internal file movement, digital approval workflow, staff attendance, tender tracking, asset inventory registers',
                'typical_software_modules' => 'Paperless File Movement Workflow, Biometric Face Attendance System, Fixed Asset Inventory Portal',
            ],
            'Insurance' => [
                'department_type'          => 'Insurance & Claims Settlement',
                'keywords'                 => 'policy claims, KYC documents OCR, cashless hospital bills, TPA approval workflow, surveyor inspection reports, fraud duplicate bill detection',
                'typical_software_modules' => 'Insurance Claim Processing Automation, AI Document & Medical Bill OCR Reader, TPA Approval Workflow Portal, Surveyor Field Mobile App',
            ],
            'insurance_claims' => [
                'department_type'          => 'Insurance & Claims Settlement',
                'keywords'                 => 'policy claims, KYC documents OCR, cashless hospital bills, TPA approval workflow, surveyor inspection reports, fraud duplicate bill detection',
                'typical_software_modules' => 'Insurance Claim Processing Automation, AI Document & Medical Bill OCR Reader, TPA Approval Workflow Portal, Surveyor Field Mobile App',
            ],
        ];

        foreach ($existingUpdates as $code => $upd) {
            $db->table('pitch_sectors')
                ->where('code', $code)
                ->orWhere('name', $code)
                ->update(array_merge($upd, ['updated_at' => $now]));
        }

        // 3. Insert new high-demand enterprise, educational & industrial sectors
        $newSectors = [
            [
                'name'                     => 'Chemical Industry & Process Manufacturing',
                'code'                     => 'chemical_industry',
                'department_type'          => 'Industrial & Chemical Manufacturing',
                'description'              => 'Chemical manufacturing plants, specialty chemicals, batch formulation units, dyes, pigments & fertilizers',
                'core_solutions'           => "1. Raw material inventory & batch/lot expiry tracking\n2. AI OCR reader for QA/QC COA lab test reports & MSDS certificates\n3. Mobile live face attendance & plant worker safety shift monitoring",
                'keywords'                 => 'raw materials inventory management, batch tracking, expiry dates, QA QC COA lab test reports, OCR data extraction from paper records, plant employee attendance, shift scheduling, safety compliance logs, warehouse chemical stock',
                'typical_software_modules' => 'Chemical Raw Material & Batch Inventory ERP, AI Lab Test (COA) OCR Reader, Plant Safety & Biometric Attendance System, Shift Rostering & Overtime Manager',
                'sort_order'               => 14,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Colleges, Universities & Higher Education',
                'code'                     => 'colleges_higher_education',
                'department_type'          => 'Higher Education & Universities',
                'description'              => 'Degree colleges, universities, engineering/management institutes, professional training colleges & polytechnics',
                'core_solutions'           => "1. Library management system with barcode/RFID book issue, return & auto-fine tracking\n2. Complete student & teacher lifecycle ERP (admissions, timetable & exams)\n3. Automated student fees management, due alerts & instant WhatsApp payment receipts\n4. Staff & faculty mobile live face biometric attendance",
                'keywords'                 => 'books management in library, barcode RFID library system, teachers and students management, student admissions CRM, budget and fees management, automated fee dues reminders, instant WhatsApp payment receipts, examination marks, faculty biometric attendance',
                'typical_software_modules' => 'Library Automation System (Barcode/RFID), College Campus & Student ERP, Fee Collection & WhatsApp Receipt Portal, Faculty Face Biometric Attendance',
                'sort_order'               => 15,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Pharmaceuticals & Biotech',
                'code'                     => 'pharmaceuticals_biotech',
                'department_type'          => 'Pharma, Formulation & Life Sciences',
                'description'              => 'Pharma formulations, API plants, biotech testing labs, CROs & drug manufacturing units',
                'core_solutions'           => "1. Batch Manufacturing Record (BMR) digitization & compliance tracking\n2. Raw material & finished formulation inventory with automated expiry management\n3. AI OCR for vendor invoices, COA certificates & test records\n4. Clean-room & shift worker mobile biometric attendance",
                'keywords'                 => 'batch manufacturing record BMR, raw materials inventory, drug expiry tracking, QA QC lab test reports OCR, 21 CFR Part 11 audit trail, employee shift biometric attendance, vendor bill processing',
                'typical_software_modules' => 'Pharma Batch Inventory & Expiry Management, BMR Document OCR Digitization, Clean-room Biometric Attendance, QA/QC Compliance System',
                'sort_order'               => 16,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Manufacturing & Industrial Engineering',
                'code'                     => 'manufacturing_engineering',
                'department_type'          => 'Industrial & Manufacturing',
                'description'              => 'Factory shop-floors, auto-ancillary, heavy engineering, fabrication, machining & assembly plants',
                'core_solutions'           => "1. Plant worker shift scheduling, overtime calculation & live face biometric attendance\n2. Machine preventive maintenance (AMC) & breakdown logging\n3. AI OCR digitization of vendor purchase bills, dispatch challans & bilty\n4. Shop-floor raw material & production batch inventory",
                'keywords'                 => 'factory worker attendance, shift scheduling, overtime tracking, machine maintenance AMC logs, dispatch challans OCR, purchase invoices, raw material stock registers, production batch tracking',
                'typical_software_modules' => 'Factory Shift & Worker Face Biometric ERP, Preventive Machine Maintenance (AMC) Portal, Dispatch Challan & Invoice OCR Reader, Shop-floor Stock Manager',
                'sort_order'               => 17,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Logistics, Warehousing & Fleet Transport',
                'code'                     => 'logistics_warehousing',
                'department_type'          => 'Logistics, Supply Chain & Transport',
                'description'              => '3PL logistics, transport contractors, cold storages, central warehouse hubs & fleet operators',
                'core_solutions'           => "1. Warehouse rack inventory & stock inward/outward tracking\n2. AI OCR digitization of lorry receipts (LR), bilty, and proof-of-delivery (POD)\n3. Driver & loading labor mobile GPS attendance and trip logging",
                'keywords'                 => 'warehouse rack inventory, stock inward outward, bilty LR receipt OCR, proof of delivery POD digitization, driver mobile GPS attendance, fleet trip tracking, vehicle fitness expiry',
                'typical_software_modules' => 'Warehouse Management System (WMS), Bilty & POD AI OCR Reader, Driver GPS & Biometric Attendance App, Vehicle Document Expiry Tracker',
                'sort_order'               => 18,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Real Estate, Construction & Infrastructure',
                'code'                     => 'real_estate_construction',
                'department_type'          => 'Real Estate & Infrastructure',
                'description'              => 'Builders, construction contractors, civil infrastructure, real estate developers & project sites',
                'core_solutions'           => "1. Site labor muster roll & contractor staff mobile face/GPS attendance\n2. AI OCR scanning of site material bills, cement/steel challans & contractor invoices\n3. Daily site progress, milestone tracking & material consumption monitoring",
                'keywords'                 => 'construction site labor attendance, contractor muster roll, material purchase bills OCR, cement steel delivery challans, daily site progress logs, contractor billing reconciliation',
                'typical_software_modules' => 'Construction Site Biometric Attendance App, Contractor Bill & Challan OCR System, Site Material Stock & Milestone Tracker',
                'sort_order'               => 19,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Hospitality, Hotels & Resorts',
                'code'                     => 'hospitality_hotels',
                'department_type'          => 'Hospitality & Leisure',
                'description'              => 'Hotels, resorts, banquet halls, restaurant chains & food services',
                'core_solutions'           => "1. Guest check-in instant Aadhaar/Passport OCR scanner\n2. Kitchen raw material inventory, recipe costing & food wastage tracking\n3. Hotel staff shift rostering & face biometric attendance\n4. Banquet booking CRM & automated WhatsApp payment reminders",
                'keywords'                 => 'guest check-in ID scanner OCR, kitchen food inventory, recipe cost tracking, hotel staff shift attendance, banquet booking CRM, billing and GST invoices, room service orders',
                'typical_software_modules' => 'Hotel Operations ERP, Guest ID Scanner OCR, Kitchen Stock & Recipe Management, Staff Biometric Attendance App, Banquet CRM',
                'sort_order'               => 20,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Retail, Supermarkets & Wholesale Distribution',
                'code'                     => 'retail_wholesale',
                'department_type'          => 'Retail & Distribution',
                'description'              => 'Supermarkets, departmental stores, retail chains, FMCG distributors & wholesale traders',
                'core_solutions'           => "1. Barcode POS billing, inventory & batch expiry alerts\n2. AI OCR reader for supplier purchase invoices & delivery notes\n3. Store staff attendance & multi-counter cash reconciliation\n4. Automated customer loyalty & WhatsApp promotional messaging",
                'keywords'                 => 'barcode billing POS, stock expiry tracking, supplier purchase invoice OCR, store cashier attendance, pending dues WhatsApp reminders, customer ledgers, inventory reorder alerts',
                'typical_software_modules' => 'Retail POS & Expiry Management System, Supplier Invoice OCR Digitizer, Store Staff Biometric Attendance, Customer Ledger & WhatsApp CRM',
                'sort_order'               => 21,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
            [
                'name'                     => 'Schools & K-12 Educational Institutions',
                'code'                     => 'schools_k12',
                'department_type'          => 'School Education (K-12)',
                'description'              => 'Public & private schools, CBSE/ICSE/State board schools, play schools & K-12 academies',
                'core_solutions'           => "1. Automated fee collection, pending dues alerts & WhatsApp receipt delivery\n2. Teacher & bus driver mobile biometric attendance & school bus GPS tracking\n3. Student report cards, marks entry & parent WhatsApp notification portal\n4. School library barcode book issue and return register",
                'keywords'                 => 'school fee collection, automated fee dues WhatsApp, teacher biometric attendance, school bus GPS, student report cards, school library books barcode, student admission inquiries',
                'typical_software_modules' => 'School Management ERP, Automated Fee Collection & WhatsApp Portal, Teacher Face Biometric App, School Library Barcode System',
                'sort_order'               => 22,
                'is_active'                => 1,
                'created_at'               => $now,
                'updated_at'               => $now,
            ],
        ];

        foreach ($newSectors as $sec) {
            $exists = $db->table('pitch_sectors')
                ->where('name', $sec['name'])
                ->orWhere('code', $sec['code'])
                ->countAllResults();

            if ($exists === 0) {
                $db->table('pitch_sectors')->insert($sec);
            } else {
                $db->table('pitch_sectors')
                    ->where('name', $sec['name'])
                    ->orWhere('code', $sec['code'])
                    ->update([
                        'department_type'          => $sec['department_type'],
                        'description'              => $sec['description'],
                        'core_solutions'           => $sec['core_solutions'],
                        'keywords'                 => $sec['keywords'],
                        'typical_software_modules' => $sec['typical_software_modules'],
                        'updated_at'               => $now,
                    ]);
            }
        }
    }

    public function down()
    {
        // Dropping added columns
        $db = \Config\Database::connect();
        $fieldsToDrop = [];
        if ($db->fieldExists('department_type', 'pitch_sectors')) {
            $fieldsToDrop[] = 'department_type';
        }
        if ($db->fieldExists('keywords', 'pitch_sectors')) {
            $fieldsToDrop[] = 'keywords';
        }
        if ($db->fieldExists('typical_software_modules', 'pitch_sectors')) {
            $fieldsToDrop[] = 'typical_software_modules';
        }

        if (!empty($fieldsToDrop)) {
            $this->forge->dropColumn('pitch_sectors', $fieldsToDrop);
        }
    }
}

<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddNewExtractionFields extends Migration
{
    public function up()
    {
        $db = \Config\Database::connect();
        $now = date('Y-m-d H:i:s');

        $newFields = [
            [
                'field_key'   => 'existing_workflow_mode',
                'label'       => 'Current Workflow Mode',
                'category'    => 'Qualification',
                'subcategory' => 'Operations',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'Enum',
                'description' => 'Current operations method stated by prospect: 100%_manual (paper registers) / hybrid_partial (some software, some paper) / fully_automated (all in software) / unclear',
                'is_core'     => 1,
                'is_enabled'  => 1,
                'sort_order'  => 19,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'existing_software_name',
                'label'       => 'Current Software / Competitor Name',
                'category'    => 'Qualification',
                'subcategory' => 'Operations',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'String',
                'description' => 'Name of existing software or vendor mentioned by prospect (e.g. Tally, Marg ERP, Busy, Custom In-House, Local Vendor, or None)',
                'is_core'     => 0,
                'is_enabled'  => 1,
                'sort_order'  => 20,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'proposal_requested',
                'label'       => 'Proposal / Brochure Requested',
                'category'    => 'Next Steps',
                'subcategory' => 'Proposal',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'Boolean',
                'description' => 'Whether prospect asked to mail or WhatsApp company proposal, brochure, or details before scheduling meeting (Yes / No)',
                'is_core'     => 1,
                'is_enabled'  => 1,
                'sort_order'  => 21,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'proposal_channel',
                'label'       => 'Preferred Proposal Delivery Channel',
                'category'    => 'Next Steps',
                'subcategory' => 'Proposal',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'Enum',
                'description' => 'Requested delivery channel for proposal: Email / WhatsApp / Both / None',
                'is_core'     => 0,
                'is_enabled'  => 1,
                'sort_order'  => 22,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'objection_category',
                'label'       => 'Primary Objection Root-Cause',
                'category'    => 'Lead Status',
                'subcategory' => 'Objection',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'Enum',
                'description' => 'Primary root-cause objection classified by AI: cost_budget / existing_software / not_decision_maker / busy_timing / direct_refusal / none',
                'is_core'     => 1,
                'is_enabled'  => 1,
                'sort_order'  => 23,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'whatsapp_consent',
                'label'       => 'WhatsApp Confirmation Consent',
                'category'    => 'Next Steps',
                'subcategory' => 'Communication',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'Boolean',
                'description' => 'Whether prospect explicitly agreed to receive meeting invite, brochure, or proposal on WhatsApp (Yes / No)',
                'is_core'     => 1,
                'is_enabled'  => 1,
                'sort_order'  => 24,
                'created_at'  => $now,
            ],
            [
                'field_key'   => 'referred_decision_maker',
                'label'       => 'Referred Decision Maker Details',
                'category'    => 'Core',
                'subcategory' => 'Verification',
                'db_table'    => 'pitch_call_answers',
                'db_column'   => 'response_value',
                'field_type'  => 'String',
                'description' => 'Name, designation, or alternate mobile number of actual decision maker if provided by colleague, receptionist, or assistant',
                'is_core'     => 0,
                'is_enabled'  => 1,
                'sort_order'  => 25,
                'created_at'  => $now,
            ],
        ];

        foreach ($newFields as $f) {
            $exists = $db->table('pitch_extraction_fields')->where('field_key', $f['field_key'])->countAllResults();
            if ($exists === 0) {
                $db->table('pitch_extraction_fields')->insert($f);
            } else {
                $db->table('pitch_extraction_fields')->where('field_key', $f['field_key'])->update($f);
            }
        }
    }

    public function down()
    {
        $db = \Config\Database::connect();
        $keys = [
            'existing_workflow_mode',
            'existing_software_name',
            'proposal_requested',
            'proposal_channel',
            'objection_category',
            'whatsapp_consent',
            'referred_decision_maker',
        ];
        $db->table('pitch_extraction_fields')->whereIn('field_key', $keys)->delete();
    }
}

<?php

namespace App\Controllers;

/**
 * SectorsController
 * Manages government departments / industry sectors used in domain-specific calling and number management.
 *
 * Routes:
 *   GET    /api/sectors          → index()
 *   GET    /api/sectors/(:num)   → show($id)
 *   POST   /api/sectors          → create()
 *   PUT    /api/sectors/(:num)   → update($id)
 *   DELETE /api/sectors/(:num)   → delete($id)
 */
class SectorsController extends ApiController
{
    /** List all sectors/departments */
    public function index()
    {
        $this->guard();
        $db = $this->db();

        $builder = $db->table('pitch_sectors');
        $all = (int)($this->request->getGet('all') ?? 0);
        if (!$all) {
            $builder->where('is_active', 1);
        }

        $rows = $builder->orderBy('sort_order', 'ASC')
            ->orderBy('id', 'ASC')
            ->get()->getResultArray();

        $rows = array_map(function ($r) {
            $r['id']         = (int) $r['id'];
            $r['sort_order'] = (int) ($r['sort_order'] ?? 0);
            $r['is_active']  = (int) ($r['is_active'] ?? 1);
            return $r;
        }, $rows);

        return $this->respond([
            'success' => true,
            'data'    => $rows,
            'count'   => count($rows),
        ]);
    }

    /** Get single sector */
    public function show($id)
    {
        $this->guard();
        $row = $this->db()->table('pitch_sectors')->where('id', (int)$id)->get()->getRowArray();
        if (!$row) {
            return $this->respond(['success' => false, 'error' => 'Sector not found'], 404);
        }
        $row['id']         = (int) $row['id'];
        $row['sort_order'] = (int) ($row['sort_order'] ?? 0);
        $row['is_active']  = (int) ($row['is_active'] ?? 1);
        return $this->respond(['success' => true, 'data' => $row]);
    }

    /** Create a new sector */
    public function create()
    {
        $this->guard();
        $b = $this->body();

        $name = trim((string)($b['name'] ?? ''));
        if ($name === '') {
            return $this->respond(['success' => false, 'error' => 'Sector name is required'], 422);
        }

        $code = trim((string)($b['code'] ?? ''));
        if ($code === '') {
            $code = strtolower(preg_replace('/[^a-zA-Z0-9_]+/', '_', trim($name)));
            $code = trim($code, '_');
        }

        $now = date('Y-m-d H:i:s');
        $data = [
            'name'                     => $name,
            'code'                     => $code,
            'department_type'          => trim((string)($b['department_type'] ?? 'Private & Enterprise')),
            'description'              => trim((string)($b['description'] ?? '')),
            'core_solutions'           => trim((string)($b['core_solutions'] ?? '')),
            'keywords'                 => trim((string)($b['keywords'] ?? '')),
            'typical_software_modules' => trim((string)($b['typical_software_modules'] ?? '')),
            'sort_order'               => (int)($b['sort_order'] ?? 0),
            'is_active'                => isset($b['is_active']) ? (int)(bool)$b['is_active'] : 1,
            'created_at'               => $now,
            'updated_at'               => $now,
        ];

        $this->db()->table('pitch_sectors')->insert($data);
        $id = $this->db()->insertID();

        $created = $this->db()->table('pitch_sectors')->where('id', $id)->get()->getRowArray();
        return $this->respond([
            'success' => true,
            'message' => 'Sector created successfully',
            'data'    => $created,
        ], 201);
    }

    /** Update an existing sector */
    public function update($id)
    {
        $this->guard();
        $db = $this->db();
        $row = $db->table('pitch_sectors')->where('id', (int)$id)->get()->getRowArray();
        if (!$row) {
            return $this->respond(['success' => false, 'error' => 'Sector not found'], 404);
        }

        $b = $this->body();
        $fields = ['updated_at' => date('Y-m-d H:i:s')];

        if (isset($b['name'])) {
            $name = trim((string)$b['name']);
            if ($name === '') {
                return $this->respond(['success' => false, 'error' => 'Sector name cannot be empty'], 422);
            }
            $fields['name'] = $name;
        }

        if (isset($b['code'])) {
            $fields['code'] = trim((string)$b['code']);
        }

        if (isset($b['department_type'])) {
            $fields['department_type'] = trim((string)$b['department_type']);
        }

        if (isset($b['description'])) {
            $fields['description'] = trim((string)$b['description']);
        }

        if (isset($b['core_solutions'])) {
            $fields['core_solutions'] = trim((string)$b['core_solutions']);
        }

        if (isset($b['keywords'])) {
            $fields['keywords'] = trim((string)$b['keywords']);
        }

        if (isset($b['typical_software_modules'])) {
            $fields['typical_software_modules'] = trim((string)$b['typical_software_modules']);
        }

        if (isset($b['sort_order'])) {
            $fields['sort_order'] = (int)$b['sort_order'];
        }

        if (isset($b['is_active'])) {
            $fields['is_active'] = (int)(bool)$b['is_active'];
        }

        $db->table('pitch_sectors')->where('id', (int)$id)->update($fields);
        $updated = $db->table('pitch_sectors')->where('id', (int)$id)->get()->getRowArray();

        return $this->respond([
            'success' => true,
            'message' => 'Sector updated successfully',
            'data'    => $updated,
        ]);
    }

    /** Delete a sector */
    public function delete($id)
    {
        $this->guard();
        $db = $this->db();
        $row = $db->table('pitch_sectors')->where('id', (int)$id)->get()->getRowArray();
        if (!$row) {
            return $this->respond(['success' => false, 'error' => 'Sector not found'], 404);
        }

        $db->table('pitch_sectors')->where('id', (int)$id)->delete();
        return $this->respond([
            'success' => true,
            'message' => 'Sector deleted successfully',
        ]);
    }
}

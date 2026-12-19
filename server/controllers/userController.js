const userRepository = require('../repositories/userRepository');

module.exports = {
  async list(req, res) {
    try {
      const users = await userRepository.list();
      res.json({ success: true, data: users });
    } catch (err) {
      res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
    }
  },

  async create(req, res) {
    try {
      const username = String(req.body?.username || '').trim();
      const password = String(req.body?.password || '');
      const fullname = String(req.body?.fullname || '').trim() || username;
      const role = req.body?.role === 'Admin' ? 'Admin' : 'Staff';
      const email = req.body?.email ? String(req.body.email).trim() : null;

      if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) {
        return res.status(400).json({ success: false, error: 'INVALID_USERNAME', message: 'ชื่อผู้ใช้ต้องเป็นภาษาอังกฤษหรือตัวเลข 3–50 ตัวอักษร' });
      }
      if (password.length < 8) {
        return res.status(400).json({ success: false, error: 'PASSWORD_TOO_SHORT', message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' });
      }
      const user = await userRepository.create({ username, password, fullname, role, email });
      res.status(201).json({ success: true, data: user });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(409).json({ success: false, error: 'USERNAME_EXISTS', message: 'ชื่อผู้ใช้นี้มีอยู่ในระบบแล้ว' });
      }
      res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
    }
  },

  async resetPassword(req, res) {
    try {
      const id = Number(req.params.id);
      const newPassword = String(req.body?.password || '');
      if (newPassword.length < 8) {
        return res.status(400).json({ success: false, error: 'PASSWORD_TOO_SHORT', message: 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร' });
      }
      const updated = await userRepository.updatePassword(id, newPassword);
      if (!updated) return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้นี้' });
      res.json({ success: true, message: 'อัปเดตรหัสผ่านเรียบร้อยแล้ว' });
    } catch (err) {
      res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
    }
  },

  async setStatus(req, res) {
    try {
      const id = Number(req.params.id);
      const result = await userRepository.updateStatus(id, Boolean(req.body?.active_status));
      if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้นี้' });
      if (result.error === 'PROTECTED_ACCOUNT') return res.status(403).json({ success: false, error: 'PROTECTED_ACCOUNT', message: 'บัญชีหลักของระบบไม่สามารถระงับการใช้งานได้' });
      res.json({ success: true, data: result.data });
    } catch (err) {
      res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
    }
  },

  async remove(req, res) {
    try {
      const id = Number(req.params.id);
      const result = await userRepository.remove(id);
      if (result.error === 'NOT_FOUND') return res.status(404).json({ success: false, error: 'USER_NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้นี้' });
      if (result.error === 'PROTECTED_ACCOUNT') return res.status(403).json({ success: false, error: 'PROTECTED_ACCOUNT', message: 'บัญชีหลักของระบบ (admin / staff) ไม่สามารถลบได้' });
      res.json({ success: true, message: 'ลบบัญชีผู้ใช้แล้ว' });
    } catch (err) {
      res.status(500).json({ success: false, error: 'SERVER_ERROR', message: err.message });
    }
  },
};

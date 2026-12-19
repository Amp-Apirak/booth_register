const crypto = require('crypto');
const settingsRepository = require('../repositories/settingsRepository');
const { DEFAULT_SETTINGS } = settingsRepository;

const IMAGE_KEYS = new Set([
  'event_logo',
  'registration_hero_image',
  'registration_brochure_image',
  'home_hero_image',
  'home_bg_image',
  'footer_bg_image',
]);

const IMAGE_URL_RE = /\/api\/v1\/settings\/image\/[a-z_]+(\?|$)/;

function baseUrlOf(req) {
  const host = req.get('host');
  if (!host) return '';
  return `${req.protocol}://${host}`;
}

function toPublicSettings(settings, req) {
  const base = baseUrlOf(req);
  const out = { ...settings };
  for (const key of IMAGE_KEYS) {
    const val = out[key];
    if (typeof val === 'string' && val.startsWith('data:image/')) {
      const hash = crypto.createHash('sha1').update(val).digest('hex').slice(0, 10);
      out[key] = `${base}/api/v1/settings/image/${key}?v=${hash}`;
    }
  }
  return out;
}

class SettingsController {
  
  // GET /api/v1/settings (Public)
  async getSettings(req, res) {
    try {
      const settings = await settingsRepository.getSettings();
      res.status(200).json({
        success: true,
        data: toPublicSettings(settings, req)
      });
    } catch (error) {
      console.error('Error fetching settings:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // GET /api/v1/settings/image/:key (Public, immutable-cached by ?v=hash)
  async getImage(req, res) {
    try {
      const { key } = req.params;
      if (!IMAGE_KEYS.has(key)) {
        return res.status(404).json({ success: false, message: 'Image not found' });
      }
      const value = await settingsRepository.getSetting(key);
      const match = typeof value === 'string' && value.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!match) {
        return res.status(404).json({ success: false, message: 'Image not found' });
      }
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', match[1]);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      return res.send(buf);
    } catch (error) {
      console.error('Error serving settings image:', error);
      return res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  // PUT /api/v1/settings (Protected)
  async updateSettings(req, res) {
    try {
      const allowedKeys = Object.keys(DEFAULT_SETTINGS);

      const updateData = {};
      for (const key of allowedKeys) {
        if (req.body[key] === undefined) continue;
        // Skip unchanged image URLs echoed back from the Settings form
        if (IMAGE_KEYS.has(key) && typeof req.body[key] === 'string' && IMAGE_URL_RE.test(req.body[key])) {
          continue;
        }
        updateData[key] = req.body[key];
      }

      // The map link is rendered as an <a href>, so only allow web URLs
      if (updateData.event_map_url && !/^https?:\/\//i.test(String(updateData.event_map_url).trim())) {
        return res.status(400).json({ success: false, message: 'ลิงก์แผนที่ต้องขึ้นต้นด้วย https://' });
      }

      const publicData = toPublicSettings(updateData, req);
      if (Object.keys(updateData).length > 0) {
        await settingsRepository.updateSettings(updateData);
        
        // Broadcast the lightweight URLs via socket so clients refresh settings immediately
        const io = req.app.get('io');
        if (io) {
          io.emit('settings:update', publicData);
        }
      }

      res.status(200).json({
        success: true,
        message: 'Settings updated successfully',
        data: publicData
      });
    } catch (error) {
      console.error('Error updating settings:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}

module.exports = new SettingsController();

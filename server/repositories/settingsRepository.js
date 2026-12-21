const { query } = require('../config/db');

// Value of every setting on a new system, and after "reset to defaults" (Settings, ADR-0017)
const DEFAULT_SETTINGS = {
  event_name: 'SMART EVENT REGISTRATION',
  event_logo: '',
  event_logo_size: '48',
  event_venue: '',
  event_address: '',
  event_building: '',
  event_floor: '',
  event_start: '',
  event_end: '',
  registration_hero_image: '',
  registration_brochure_image: '',
  registration_intro: '',
  registration_objectives: '',
  registration_terms: '',
  // Footer: organizer, attendee help contacts, map link and privacy policy
  organizer_name: '',
  contact_phone: '',
  contact_email: '',
  contact_line: '',
  event_map_url: '',
  privacy_policy: '',
  // Event Theme & Visual Customizer
  theme_preset: 'tech',
  theme_tone_count: '3',
  theme_color_1: '#6366f1',
  theme_color_2: '#8b5cf6',
  theme_color_3: '#06b6d4',
  home_card_style: 'holo',
  home_hero_image: '',
  home_bg_pattern: 'aurora',
  home_bg_image: '',
  footer_style: 'glass',
  footer_bg_image: '',
  // Registration Layout & Dynamic Custom Fields
  registration_layout: 'classic',
  registration_base_fields: '{}',
  registration_custom_fields: '[]',
  // Thai National ID Smart Card Reader
  id_card_reader_enabled: '1',
  id_card_reader_url: 'http://localhost:40300/api/thaiid/read',
  id_card_download_url: 'https://drive.google.com/file/d/1-xYbNN1GkoB0uh4f6rz-v_zH6p8lrFZh/view?usp=sharing',
};

// The settings each Settings tab edits (and resets)
const SETTINGS_GROUPS = {
  general: [
    'event_name', 'event_logo', 'event_logo_size', 'event_venue', 'event_address', 'event_building', 'event_floor', 'event_start', 'event_end',
    'organizer_name', 'contact_phone', 'contact_email', 'contact_line', 'event_map_url', 'privacy_policy',
    'theme_preset', 'theme_tone_count', 'theme_color_1', 'theme_color_2', 'theme_color_3',
    'home_card_style', 'home_hero_image', 'home_bg_pattern', 'home_bg_image', 'footer_style', 'footer_bg_image',
  ],
  registration: [
    'registration_hero_image', 'registration_brochure_image', 'registration_intro', 'registration_objectives', 'registration_terms',
    'registration_layout', 'registration_base_fields', 'registration_custom_fields',
    'id_card_reader_enabled', 'id_card_reader_url', 'id_card_download_url',
  ],
};

class SettingsRepository {
  /**
   * Initializes the settings table and default values if not exists
   */
  async initTable() {
    try {
      const createTableQuery = `
        CREATE TABLE IF NOT EXISTS settings (
          key VARCHAR(50) PRIMARY KEY,
          value TEXT NOT NULL
        );
      `;
      await query(createTableQuery);

      // Insert defaults if not exist
      const entries = Object.entries(DEFAULT_SETTINGS);
      const rows = entries.map((_, i) => `($${i * 2 + 1}, $${i * 2 + 2})`).join(', ');
      await query(`INSERT INTO settings (key, value) VALUES ${rows} ON CONFLICT (key) DO NOTHING`, entries.flat());
      console.log('✅ Settings table initialized.');
    } catch (error) {
      console.error('❌ Failed to initialize settings table:', error.message);
      throw error;
    }
  }

  /**
   * Gets all settings as a key-value object
   */
  async getSettings() {
    const text = 'SELECT key, value FROM settings';
    const result = await query(text);

    const settings = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });

    // Fallbacks just in case
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      if (settings[key] === undefined) settings[key] = value;
    }
    if (!settings.event_name) settings.event_name = DEFAULT_SETTINGS.event_name;

    return settings;
  }

  async getSetting(key) {
    const result = await query('SELECT value FROM settings WHERE key = $1', [key]);
    return result.rows[0]?.value ?? DEFAULT_SETTINGS[key] ?? '';
  }

  /**
   * Updates multiple settings
   * @param {Object} settingsObj - Key-value pairs of settings to update
   */
  async updateSettings(settingsObj) {
    const keys = Object.keys(settingsObj);
    if (keys.length === 0) return true;

    for (const key of keys) {
      const text = `
        INSERT INTO settings (key, value) 
        VALUES ($1, $2) 
        ON CONFLICT (key) DO UPDATE SET value = $2
      `;
      await query(text, [key, settingsObj[key]]);
    }
    
    return true;
  }
}

module.exports = new SettingsRepository();
module.exports.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
module.exports.SETTINGS_GROUPS = SETTINGS_GROUPS;

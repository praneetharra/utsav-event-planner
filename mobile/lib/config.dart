// The same Supabase project as the website (config.js). The publishable key is meant to be
// public: row level security in the database decides what each signed-in person can read and change.
class AppConfig {
  static const supabaseUrl = 'https://fwvimvgsnhzxqefnwhns.supabase.co';
  static const supabaseKey = 'sb_publishable_P1z6zIZI2WocFWIeWBKmDw_PmuQjWRd';
  static const photoBucket = 'utsav-photos';
  static String get photoBase => '$supabaseUrl/storage/v1/object/public/$photoBucket/';
}

// Brand settings, kept in step with brand.js on the website. Change `name` to rename the app's screens.
class Brand {
  static const name = 'UtsavDost';
  static const tagline = 'Plan every ceremony, together';
  static const pitch = 'One place for the whole celebration: every ceremony, every vendor, everyone helping.';
  static const demoPassword = 'demo123';
}

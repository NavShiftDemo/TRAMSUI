import { AppLanguage, AppTheme } from '../types';

export const APP_LANGUAGES: Array<{ code: AppLanguage; label: string; nativeLabel: string; voiceCode: string }> = [
  { code: 'en', label: 'English', nativeLabel: 'English', voiceCode: 'en-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', voiceCode: 'ta-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', voiceCode: 'hi-IN' },
];

export const APP_THEMES: Array<{
  id: AppTheme;
  label: string;
  swatch: string;
  sidebarSwatch: string;
}> = [
  { id: 'indigo', label: 'Midnight Indigo', swatch: '#4f46e5', sidebarSwatch: '#0f172a' },
  { id: 'teal', label: 'Ocean Teal', swatch: '#0d9488', sidebarSwatch: '#042f2e' },
  { id: 'violet', label: 'Royal Violet', swatch: '#7c3aed', sidebarSwatch: '#1e1b4b' },
  { id: 'amber', label: 'Warm Amber', swatch: '#d97706', sidebarSwatch: '#1c1917' },
  { id: 'dark', label: 'Dark Obsidian', swatch: '#38bdf8', sidebarSwatch: '#090d16' },
];

type TranslationDict = Record<string, { en: string; ta: string; hi: string }>;

export const UI_TRANSLATIONS: TranslationDict = {
  // Brand & Workspace
  'Enterprise Workspace': { en: 'Enterprise Workspace', ta: 'நிறுவன பணியிடம்', hi: 'एंटरप्राइज़ कार्यक्षेत्र' },
  'TRAMS Console': { en: 'TRAMS Console', ta: 'TRAMS கட்டுப்பாட்டு தளம்', hi: 'TRAMS कंसोल' },
  'Live': { en: 'Live', ta: 'நேரலை', hi: 'लाइव' },
  'Overview': { en: 'Overview', ta: 'மேலோட்டம்', hi: 'अवलोकन' },
  'Fleet & People': { en: 'Fleet & People', ta: 'வாகனங்கள் & பணியாளர்கள்', hi: 'बेड़ा और स्टाफ' },
  'Operations': { en: 'Operations', ta: 'செயல்பாடுகள்', hi: 'संचालन' },
  'Finance & Logs': { en: 'Finance & Logs', ta: 'நிதி & பதிவுகள்', hi: 'वित्त और लॉग' },
  'Dashboard': { en: 'Dashboard', ta: 'முகப்பு பலகை', hi: 'डैशबोर्ड' },
  'Organizations': { en: 'Organizations', ta: 'நிறுவனங்கள்', hi: 'संगठन' },
  'Vehicles': { en: 'Vehicles', ta: 'வாகனங்கள்', hi: 'वाहन' },
  'Implements': { en: 'Implements', ta: 'உபகரணங்கள்', hi: 'उपकरण' },
  'Drivers': { en: 'Drivers', ta: 'ஓட்டுநர்கள்', hi: 'ड्राइवर' },
  'Jobs & Trips': { en: 'Jobs & Trips', ta: 'பணிகள் & பயணங்கள்', hi: 'कार्य और यात्राएं' },
  'Expenses': { en: 'Expenses', ta: 'செலவுகள்', hi: 'खर्च' },
  'Maintenance': { en: 'Maintenance', ta: 'பராமரிப்பு', hi: 'रखरखाव' },
  'Financials': { en: 'Financials', ta: 'நிதி நிர்வாகம்', hi: 'वित्तीय प्रबंधन' },
  'Reports': { en: 'Reports', ta: 'அறிக்கைகள்', hi: 'रिपोर्ट' },
  'Audit & Logs': { en: 'Audit & Logs', ta: 'தணிக்கை & பதிவுகள்', hi: 'ऑडिट और लॉग' },
  'Settings': { en: 'Settings', ta: 'அமைப்புகள்', hi: 'सेटिंग्स' },
  'Log out': { en: 'Log out', ta: 'வெளியேறு', hi: 'लॉग आउट' },
  'Sign out': { en: 'Sign out', ta: 'வெளியேறு', hi: 'साइन आउट' },
  'Driver Portal': { en: 'Driver Portal', ta: 'ஓட்டுநர் தளம்', hi: 'ड्राइवर पोर्टल' },

  // Header Controls & Preferences
  'Language': { en: 'Language', ta: 'மொழி', hi: 'भाषा' },
  'Theme': { en: 'Theme', ta: 'தீம்', hi: 'थीम' },
  'Change Password': { en: 'Change Password', ta: 'கடவுச்சொல் மாற்று', hi: 'पासवर्ड बदलें' },
  'Current Password': { en: 'Current Password', ta: 'தற்போதைய கடவுச்சொல்', hi: 'वर्तमान पासवर्ड' },
  'New Password': { en: 'New Password', ta: 'புதிய கடவுச்சொல்', hi: 'नया पासवर्ड' },
  'Confirm New Password': { en: 'Confirm New Password', ta: 'புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்', hi: 'नए पासवर्ड की पुष्टि करें' },
  'Update Password': { en: 'Update Password', ta: 'கடவுச்சொல்லை புதுப்பிக்கவும்', hi: 'पासवर्ड अपडेट करें' },
  'Updating...': { en: 'Updating...', ta: 'புதுப்பிக்கிறது...', hi: 'अपडेट हो रहा है...' },
  'Switch Tenant': { en: 'Switch Tenant', ta: 'நிறுவனத்தை மாற்று', hi: 'टेनेंट बदलें' },
  'All Tenants': { en: 'All Tenants', ta: 'அனைத்து நிறுவனங்களும்', hi: 'सभी टेनेंट' },
  'All Tenants (System)': { en: 'All Tenants (System)', ta: 'அனைத்து நிறுவனங்களும் (அமைப்பு)', hi: 'सभी टेनेंट (सिस्टम)' },
  'Active Scope': { en: 'Active Scope', ta: 'செயலில் உள்ள நிறுவனம்', hi: 'सक्रिय दायरा' },
  'Voice input': { en: 'Voice input', ta: 'குரல் உள்ளீடு', hi: 'वॉयस इनपुट' },
  'Listening... Speak now': { en: 'Listening... Speak now', ta: 'கேட்கிறது... இப்போது பேசவும்', hi: 'सुन रहा है... अभी बोलें' },
  'Voice search...': { en: 'Speak to search or add', ta: 'தேட அல்லது சேர்க்க பேசவும்', hi: 'खोजने या जोड़ने के लिए बोलें' },
  'Voice language': { en: 'Voice language', ta: 'குரல் மொழி', hi: 'वॉयस भाषा' },
  'Auto (App Language)': { en: 'Auto (App Language)', ta: 'தானியங்கி (பயன்பாட்டு மொழி)', hi: 'स्वतः (ऐप भाषा)' },

  // Common Actions & Table Labels
  'Add': { en: 'Add', ta: 'சேர்', hi: 'जोड़ें' },
  'Create': { en: 'Create', ta: 'உருவாக்கு', hi: 'बनाएं' },
  'Save': { en: 'Save', ta: 'சேமி', hi: 'सहेजें' },
  'Save Changes': { en: 'Save Changes', ta: 'மாற்றங்களைச் சேமி', hi: 'बदलाव सहेजें' },
  'Update': { en: 'Update', ta: 'புதுப்பி', hi: 'अपडेट करें' },
  'Edit': { en: 'Edit', ta: 'திருத்து', hi: 'संपादित करें' },
  'Delete': { en: 'Delete', ta: 'நீக்கு', hi: 'हटाएं' },
  'Cancel': { en: 'Cancel', ta: 'ரத்து செய்', hi: 'रद्द करें' },
  'Close': { en: 'Close', ta: 'மூடு', hi: 'बंद करें' },
  'Refresh': { en: 'Refresh', ta: 'புதுப்பி', hi: 'रीफ्रेश करें' },
  'Reset': { en: 'Reset', ta: 'மீட்டமை', hi: 'रीसेट करें' },
  'Filter': { en: 'Filter', ta: 'வடிகட்டி', hi: 'फ़िल्टर' },
  'Search': { en: 'Search', ta: 'தேடு', hi: 'खोजें' },
  'Search...': { en: 'Search...', ta: 'தேடு...', hi: 'खोजें...' },
  'Actions': { en: 'Actions', ta: 'செயல்கள்', hi: 'कार्रवाइयां' },
  'Showing': { en: 'Showing', ta: 'காண்பிக்கப்படுகிறது', hi: 'दिखा रहा है' },
  'of': { en: 'of', ta: 'மொத்தம்', hi: 'में से' },
  'records': { en: 'records', ta: 'பதிவுகள்', hi: 'रिकॉर्ड' },
  'Page': { en: 'Page', ta: 'பக்கம்', hi: 'पृष्ठ' },
  'No records found': { en: 'No records found', ta: 'பதிவுகள் எதுவும் இல்லை', hi: 'कोई रिकॉर्ड नहीं मिला' },
  'There are no items matching your current criteria.': {
    en: 'There are no items matching your current criteria.',
    ta: 'உங்கள் தேடலுக்கு பொருந்தும் பதிவுகள் எதுவும் இல்லை.',
    hi: 'आपके वर्तमान मानदंडों से मेल खाने वाला कोई रिकॉर्ड नहीं है।',
  },
  'Type to search or add new...': {
    en: 'Type to search or add new...',
    ta: 'தேட அல்லது புதியதைச் சேர்க்க தட்டச்சு செய்க...',
    hi: 'खोजने या नया जोड़ने के लिए लिखें...',
  },
  'Type to filter...': { en: 'Type to filter...', ta: 'வடிகட்ட தட்டச்சு செய்க...', hi: 'फ़िल्टर करने के लिए लिखें...' },
  'No matching options': { en: 'No matching options', ta: 'பொருத்தமான விருப்பங்கள் இல்லை', hi: 'कोई मेल खाने वाला विकल्प नहीं' },
  'Adding': { en: 'Adding', ta: 'சேர்க்கிறது', hi: 'जोड़ा जा रहा है' },
  'Clear': { en: 'Clear', ta: 'அழி', hi: 'साफ़ करें' },

  // Status & Common Columns
  'Active': { en: 'Active', ta: 'செயலில்', hi: 'सक्रिय' },
  'Inactive': { en: 'Inactive', ta: 'செயலற்றது', hi: 'निष्क्रिय' },
  'Completed': { en: 'Completed', ta: 'முடிந்தது', hi: 'पूर्ण' },
  'Pending': { en: 'Pending', ta: 'நிலுவையில்', hi: 'लंबित' },
  'In Progress': { en: 'In Progress', ta: 'நடைபெறுகிறது', hi: 'प्रगति में' },
  'Planned': { en: 'Planned', ta: 'திட்டமிடப்பட்டது', hi: 'नियोजित' },
  'Cancelled': { en: 'Cancelled', ta: 'ரத்து செய்யப்பட்டது', hi: 'रद्द' },
  'Paid': { en: 'Paid', ta: 'செலுத்தப்பட்டது', hi: 'भुगतान किया' },
  'Partial': { en: 'Partial', ta: 'பகுதி', hi: 'आंशिक' },
  'Unpaid': { en: 'Unpaid', ta: 'செலுத்தப்படாதது', hi: 'अवैतनिक' },
  'Status': { en: 'Status', ta: 'நிலை', hi: 'स्थिति' },
  'Name': { en: 'Name', ta: 'பெயர்', hi: 'नाम' },
  'Description': { en: 'Description', ta: 'விளக்கம்', hi: 'विवरण' },

  // Audit Logs Tabs & Access
  'Audit & System Logs': { en: 'Audit & System Logs', ta: 'தணிக்கை & கணினி பதிவுகள்', hi: 'ऑडिट और सिस्टम लॉग' },
  'Data Audits': { en: 'Data Audits', ta: 'தரவு தணிக்கை', hi: 'डेटा ऑडिट' },
  'Error Logs': { en: 'Error Logs', ta: 'பிழை பதிவுகள்', hi: 'त्रुटि लॉग' },
  'Login History': { en: 'Login History', ta: 'உள்நுழைவு வரலாறு', hi: 'लॉगिन इतिहास' },
  'Tracked Tables': { en: 'Tracked Tables', ta: 'கண்காணிக்கப்படும் அட்டவணைகள்', hi: 'ट्रैक की गई तालिकाएँ' },
  'Table Name': { en: 'Table Name', ta: 'அட்டவணை பெயர்', hi: 'तालिका का नाम' },
  'Record ID': { en: 'Record ID', ta: 'பதிவு எண்', hi: 'रिकॉर्ड आईडी' },
  'Changed Columns': { en: 'Changed Columns', ta: 'மாற்றப்பட்ட நெடுவரிசைகள்', hi: 'बदले गए कॉलम' },
  'Old Values': { en: 'Old Values', ta: 'பழைய மதிப்புகள்', hi: 'पुराने मान' },
  'New Values': { en: 'New Values', ta: 'புதிய மதிப்புகள்', hi: 'नए मान' },
  'Timestamp': { en: 'Timestamp', ta: 'நேர முத்திரை', hi: 'समय' },
  'Tenant': { en: 'Tenant', ta: 'நிறுவனம்', hi: 'टेनेंट' },

  // Public / Navbar
  'Sign In': { en: 'Sign In', ta: 'உள்நுழைக', hi: 'साइन इन' },
  'Reset Password': { en: 'Reset Password', ta: 'கடவுச்சொல் மீட்டமை', hi: 'पासवर्ड रीसेट' },
  'Register Organization': { en: 'Register Organization', ta: 'நிறுவனத்தைப் பதிவு செய்க', hi: 'संगठन पंजीकृत करें' },
};

const NORMALIZED_LOOKUP: Record<AppLanguage, Map<string, string>> = {
  en: new Map(),
  ta: new Map(),
  hi: new Map(),
};

Object.entries(UI_TRANSLATIONS).forEach(([key, entry]) => {
  const k = key.trim().toLowerCase();
  const en = entry.en.trim().toLowerCase();
  (['en', 'ta', 'hi'] as AppLanguage[]).forEach((lang) => {
    NORMALIZED_LOOKUP[lang].set(k, entry[lang]);
    NORMALIZED_LOOKUP[lang].set(en, entry[lang]);
  });
});

export function lookupStaticTranslation(text: string, lang: AppLanguage): string | undefined {
  const exact = UI_TRANSLATIONS[text];
  if (exact) return exact[lang];
  return NORMALIZED_LOOKUP[lang].get(text.trim().toLowerCase());
}

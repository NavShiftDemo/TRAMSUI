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
  'Fleet & Assets': { en: 'Fleet & Assets', ta: 'வாகனங்கள் & சொத்துக்கள்', hi: 'बेड़ा और संपत्ति' },
  'Fleet & People': { en: 'Fleet & People', ta: 'வாகனங்கள் & பணியாளர்கள்', hi: 'बेड़ा और स्टाफ' },
  'Fleet Operations': { en: 'Fleet Operations', ta: 'வாகன செயல்பாடுகள்', hi: 'बेड़ा संचालन' },
  'Operations & Billing': { en: 'Operations & Billing', ta: 'செயல்பாடுகள் & பில்லிங்', hi: 'संचालन और बिलिंग' },
  'Operations': { en: 'Operations', ta: 'செயல்பாடுகள்', hi: 'संचालन' },
  'Finance & Reports': { en: 'Finance & Reports', ta: 'நிதி & அறிக்கைகள்', hi: 'वित्त और रिपोर्ट' },
  'Finance & Logs': { en: 'Finance & Logs', ta: 'நிதி & பதிவுகள்', hi: 'वित्त और लॉग' },
  'Governance': { en: 'Governance', ta: 'நிர்வாக கட்டுப்பாடு', hi: 'शासन और नियंत्रण' },
  'Dashboard': { en: 'Dashboard', ta: 'முகப்பு பலகை', hi: 'डैशबोर्ड' },
  'Organizations': { en: 'Organizations', ta: 'நிறுவனங்கள்', hi: 'संगठन' },
  'Vehicles': { en: 'Vehicles', ta: 'வாகனங்கள்', hi: 'वाहन' },
  'Vehicles & Masters': { en: 'Vehicles & Masters', ta: 'வாகனங்கள் & முதன்மை தரவு', hi: 'वाहन और मास्टर्स' },
  'Vehicles & Fleet Masters': { en: 'Vehicles & Fleet Masters', ta: 'வாகனங்கள் & முதன்மை பட்டியல்', hi: 'वाहन और बेड़ा मास्टर्स' },
  'Implements': { en: 'Implements', ta: 'உபகரணங்கள்', hi: 'उपकरण' },
  'Drivers': { en: 'Drivers', ta: 'ஓட்டுநர்கள்', hi: 'ड्राइवर' },
  'Drivers & Operators': { en: 'Drivers & Operators', ta: 'ஓட்டுநர்கள் & இயக்குபவர்கள்', hi: 'ड्राइवर और ऑपरेटर' },
  'Jobs & Trips': { en: 'Jobs & Trips', ta: 'பணிகள் & பயணங்கள்', hi: 'कार्य और यात्राएं' },
  'Jobs & Rate Cards': { en: 'Jobs & Rate Cards', ta: 'பணிகள் & கட்டண அட்டைகள்', hi: 'कार्य और दर कार्ड' },
  'Jobs': { en: 'Jobs', ta: 'பணிகள்', hi: 'कार्य' },
  'Expenses': { en: 'Expenses', ta: 'செலவுகள்', hi: 'खर्च' },
  'Maintenance': { en: 'Maintenance', ta: 'பராமரிப்பு', hi: 'रखरखाव' },
  'Financials': { en: 'Financials', ta: 'நிதி நிர்வாகம்', hi: 'वित्तीय प्रबंधन' },
  'Financials & Payroll': { en: 'Financials & Payroll', ta: 'நிதி & சம்பளம்', hi: 'वित्त और वेतन' },
  'Reports': { en: 'Reports', ta: 'அறிக்கைகள்', hi: 'रिपोर्ट' },
  'Audit & Logs': { en: 'Audit & Logs', ta: 'தணிக்கை & பதிவுகள்', hi: 'ऑडिट और लॉग' },
  'Audit & Error Logs': { en: 'Audit & Error Logs', ta: 'தணிக்கை & பிழை பதிவுகள்', hi: 'ऑडिट और त्रुटि लॉग' },
  'Settings': { en: 'Settings', ta: 'அமைப்புகள்', hi: 'सेटिंग्स' },
  'Users, Roles & RBAC': { en: 'Users, Roles & RBAC', ta: 'பயனர்கள், பொறுப்புகள் & அனுமதிகள்', hi: 'उपयोगकर्ता, भूमिकाएँ और RBAC' },
  'Log out': { en: 'Log out', ta: 'வெளியேறு', hi: 'लॉग आउट' },
  'Sign out': { en: 'Sign out', ta: 'வெளியேறு', hi: 'साइन आउट' },
  'Driver Portal': { en: 'Driver Portal', ta: 'ஓட்டுநர் தளம்', hi: 'ड्राइवर पोर्टल' },

  // Header Controls & Preferences
  'Language': { en: 'Language', ta: 'மொழி', hi: 'भाषा' },
  'Theme': { en: 'Theme', ta: 'தீம்', hi: 'थीम' },
  'Midnight Indigo': { en: 'Midnight Indigo', ta: 'நள்ளிரவு இண்டிகோ', hi: 'मिडनाइट इंडिगो' },
  'Ocean Teal': { en: 'Ocean Teal', ta: 'கடல் நீலப்பச்சை', hi: 'ओशन टील' },
  'Royal Violet': { en: 'Royal Violet', ta: 'அரச ஊதா', hi: 'रॉयल वायलेट' },
  'Warm Amber': { en: 'Warm Amber', ta: 'மஞ்சள் ஆம்பர்', hi: 'वार्म एम्बर' },
  'Dark Obsidian': { en: 'Dark Obsidian', ta: 'இருள் அப்சிடியன்', hi: 'डार्क ओब्सीडियन' },
  'Change Password': { en: 'Change Password', ta: 'கடவுச்சொல் மாற்று', hi: 'पासवर्ड बदलें' },
  'Current Password': { en: 'Current Password', ta: 'தற்போதைய கடவுச்சொல்', hi: 'वर्तमान पासवर्ड' },
  'New Password': { en: 'New Password', ta: 'புதிய கடவுச்சொல்', hi: 'नया पासवर्ड' },
  'Confirm New Password': { en: 'Confirm New Password', ta: 'புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்', hi: 'नए पासवर्ड की पुष्टि करें' },
  'Update Password': { en: 'Update Password', ta: 'கடவுச்சொல்லை புதுப்பிக்கவும்', hi: 'पासवर्ड अपडेट करें' },
  'Updating...': { en: 'Updating...', ta: 'புதுப்பிக்கிறது...', hi: 'अपडेट हो रहा है...' },
  'Switch Tenant': { en: 'Switch Tenant', ta: 'நிறுவனத்தை மாற்று', hi: 'टेनेंट बदलें' },
  'All Tenants': { en: 'All Tenants', ta: 'அனைத்து நிறுவனங்களும்', hi: 'सभी टेनेंट' },
  'All Tenants (System)': { en: 'All Tenants (System)', ta: 'அனைத்து நிறுவனங்களும் (அமைப்பு)', hi: 'सभी टेनेंट (सिस्टम)' },
  'Organization': { en: 'Organization', ta: 'நிறுவனம்', hi: 'संगठन' },
  'Active Scope': { en: 'Active Scope', ta: 'செயலில் உள்ள நிறுவனம்', hi: 'सक्रिय दायरा' },
  'Voice input': { en: 'Voice input', ta: 'குரல் உள்ளீடு', hi: 'वॉयस इनपुट' },
  'Listening... Speak now': { en: 'Listening... Speak now', ta: 'கேட்கிறது... இப்போது பேசவும்', hi: 'सुन रहा है... अभी बोलें' },
  'Voice language': { en: 'Voice language', ta: 'குரல் மொழி', hi: 'वॉयस भाषा' },
  'Auto (App Language)': { en: 'Auto (App Language)', ta: 'தானியங்கி (பயன்பாட்டு மொழி)', hi: 'स्वतः (ऐप भाषा)' },
  'Required': { en: 'Required', ta: 'கட்டாயமானது', hi: 'अनिवार्य' },

  // Common Actions & Modal / Table Chrome
  'Select': { en: 'Select', ta: 'தேர்ந்தெடுக்கவும்', hi: 'चुनें' },
  'Select an option...': { en: 'Select an option...', ta: 'ஒரு விருப்பத்தைத் தேர்ந்தெடுக்கவும்...', hi: 'एक विकल्प चुनें...' },
  'Select date': { en: 'Select date', ta: 'தேதியைத் தேர்ந்தெடுக்கவும்', hi: 'तारीख चुनें' },
  'Today': { en: 'Today', ta: 'இன்று', hi: 'आज' },
  'Add': { en: 'Add', ta: 'சேர்', hi: 'जोड़ें' },
  'Create': { en: 'Create', ta: 'உருவாக்கு', hi: 'बनाएं' },
  'Save': { en: 'Save', ta: 'சேமி', hi: 'सहेजें' },
  'Save Changes': { en: 'Save Changes', ta: 'மாற்றங்களைச் சேமி', hi: 'बदलाव सहेजें' },
  'Update': { en: 'Update', ta: 'புதுப்பி', hi: 'अपडेट करें' },
  'Edit': { en: 'Edit', ta: 'திருத்து', hi: 'संपादित करें' },
  'Delete': { en: 'Delete', ta: 'நீக்கு', hi: 'हटाएं' },
  'Confirm Delete': { en: 'Confirm Delete', ta: 'நீக்குவதை உறுதி செய்க', hi: 'हटाने की पुष्टि करें' },
  'Are you sure you want to delete this record? This action performs a soft-delete and logs an audit entry.': {
    en: 'Are you sure you want to delete this record? This action performs a soft-delete and logs an audit entry.',
    ta: 'இந்தப் பதிவை நிச்சயமாக நீக்க வேண்டுமா? இது தற்காலிக நீக்கம் செய்து தணிக்கையில் பதிவு செய்யும்.',
    hi: 'क्या आप वाकई इस रिकॉर्ड को हटाना चाहते हैं? यह सॉफ्ट-डिलीट करके ऑडिट प्रविष्टि दर्ज करेगा।',
  },
  'Share Globally with All Tenants (Tenant ID: 0)': {
    en: 'Share Globally with All Tenants (Tenant ID: 0)',
    ta: 'அனைத்து நிறுவனங்களுடனும் பகிர்க (Tenant ID: 0)',
    hi: 'सभी टेनेंट के साथ वैश्विक रूप से साझा करें (Tenant ID: 0)',
  },
  'Leave unchecked to save exclusively for your current organization.': {
    en: 'Leave unchecked to save exclusively for your current organization.',
    ta: 'உங்கள் தற்போதைய நிறுவனத்திற்கு மட்டும் சேமிக்க தேர்வு செய்யாமல் விடவும்.',
    hi: 'केवल अपने वर्तमान संगठन के लिए सहेजने हेतु इसे अनचेक छोड़ें।',
  },
  'Cancel': { en: 'Cancel', ta: 'ரத்து செய்', hi: 'रद्द करें' },
  'Close': { en: 'Close', ta: 'மூடு', hi: 'बंद करें' },
  'Refresh': { en: 'Refresh', ta: 'புதுப்பி', hi: 'रीफ्रेश करें' },
  'Reset': { en: 'Reset', ta: 'மீட்டமை', hi: 'रीसेट करें' },
  'Filter': { en: 'Filter', ta: 'வடிகட்டி', hi: 'फ़िल्टर' },
  'Search': { en: 'Search', ta: 'தேடு', hi: 'खोजें' },
  'Search...': { en: 'Search...', ta: 'தேடு...', hi: 'खोजें...' },
  'Search records...': { en: 'Search records...', ta: 'பதிவுகளைத் தேடுங்கள்...', hi: 'रिकॉर्ड खोजें...' },
  'Actions': { en: 'Actions', ta: 'செயல்கள்', hi: 'कार्रवाइयां' },
  'Showing': { en: 'Showing', ta: 'காண்பிக்கப்படுகிறது', hi: 'दिखा रहा है' },
  'of': { en: 'of', ta: 'மொத்தம்', hi: 'में से' },
  'records': { en: 'records', ta: 'பதிவுகள்', hi: 'रिकॉर्ड' },
  'Page': { en: 'Page', ta: 'பக்கம்', hi: 'पृष्ठ' },
  'Loading...': { en: 'Loading...', ta: 'ஏற்றுகிறது...', hi: 'लोड हो रहा है...' },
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

  // Calendar Months
  'January': { en: 'January', ta: 'ஜனவரி', hi: 'जनवरी' },
  'February': { en: 'February', ta: 'பிப்ரவரி', hi: 'फ़रवरी' },
  'March': { en: 'March', ta: 'மார்ச்', hi: 'मार्च' },
  'April': { en: 'April', ta: 'ஏப்ரல்', hi: 'अप्रैल' },
  'May': { en: 'May', ta: 'மே', hi: 'मई' },
  'June': { en: 'June', ta: 'ஜூன்', hi: 'जून' },
  'July': { en: 'July', ta: 'ஜூலை', hi: 'जुलाई' },
  'August': { en: 'August', ta: 'ஆகஸ்ட்', hi: 'अगस्त' },
  'September': { en: 'September', ta: 'செப்டம்பர்', hi: 'सितंबर' },
  'October': { en: 'October', ta: 'அக்டோபர்', hi: 'अक्टूबर' },
  'November': { en: 'November', ta: 'நவம்பர்', hi: 'नवंबर' },
  'December': { en: 'December', ta: 'டிசம்பர்', hi: 'दिसंबर' },

  // Domain Modules, Tabs & Common Form Fields
  'Categories': { en: 'Categories', ta: 'வகைப்பாடுகள்', hi: 'श्रेणियाँ' },
  'Types': { en: 'Types', ta: 'வகைகள்', hi: 'प्रकार' },
  'Brands': { en: 'Brands', ta: 'பிராண்டுகள்', hi: 'ब्रांड' },
  'Fuel Types': { en: 'Fuel Types', ta: 'எரிபொருள் வகைகள்', hi: 'ईंधन प्रकार' },
  'Add Vehicle': { en: 'Add Vehicle', ta: 'வாகனம் சேர்', hi: 'वाहन जोड़ें' },
  'Create Job': { en: 'Create Job', ta: 'பணி உருவாக்கு', hi: 'कार्य बनाएं' },
  'Rate Cards': { en: 'Rate Cards', ta: 'கட்டண அட்டைகள்', hi: 'दर कार्ड' },
  'Add Rate Card': { en: 'Add Rate Card', ta: 'கட்டண அட்டை சேர்', hi: 'दर कार्ड जोड़ें' },
  'Waiting & Additional Charges': { en: 'Waiting & Additional Charges', ta: 'காத்திருப்பு & கூடுதல் கட்டணங்கள்', hi: 'प्रतीक्षा और अतिरिक्त शुल्क' },
  'Add Waiting Charge': { en: 'Add Waiting Charge', ta: 'காத்திருப்பு கட்டணம் சேர்', hi: 'प्रतीक्षा शुल्क जोड़ें' },
  'Payments': { en: 'Payments', ta: 'பணம் செலுத்துதல்', hi: 'भुगतान' },
  'Job Payments': { en: 'Job Payments', ta: 'பணி கட்டணங்கள்', hi: 'कार्य भुगतान' },
  'Maintenance Records': { en: 'Maintenance Records', ta: 'பராமரிப்பு பதிவுகள்', hi: 'रखरखाव रिकॉर्ड' },
  'Log Service Record': { en: 'Log Service Record', ta: 'சேவை பதிவு செய்', hi: 'सर्विस रिकॉर्ड जोड़ें' },
  'Maintenance Types': { en: 'Maintenance Types', ta: 'பராமரிப்பு வகைகள்', hi: 'रखरखाव प्रकार' },
  'Add Maintenance Type': { en: 'Add Maintenance Type', ta: 'பராமரிப்பு வகை சேர்', hi: 'रखरखाव प्रकार जोड़ें' },
  'Expense Categories': { en: 'Expense Categories', ta: 'செலவு வகைகள்', hi: 'खर्च श्रेणियाँ' },
  'Add Category': { en: 'Add Category', ta: 'வகை சேர்', hi: 'श्रेणी जोड़ें' },
  'Add Expense': { en: 'Add Expense', ta: 'செலவு சேர்', hi: 'खर्च जोड़ें' },
  'Vehicle': { en: 'Vehicle', ta: 'வாகனம்', hi: 'वाहन' },
  'Vehicle No.': { en: 'Vehicle No.', ta: 'வாகன எண்', hi: 'वाहन नंबर' },
  'Vehicle Number': { en: 'Vehicle Number', ta: 'வாகன எண்', hi: 'वाहन नंबर' },
  'Model': { en: 'Model', ta: 'மாடல்', hi: 'मॉडल' },
  'Model Name': { en: 'Model Name', ta: 'மாடல் பெயர்', hi: 'मॉडल का नाम' },
  'Type': { en: 'Type', ta: 'வகை', hi: 'प्रकार' },
  'Vehicle Type': { en: 'Vehicle Type', ta: 'வாகன வகை', hi: 'वाहन का प्रकार' },
  'Brand': { en: 'Brand', ta: 'பிராண்ட்', hi: 'ब्रांड' },
  'Fuel': { en: 'Fuel', ta: 'எரிபொருள்', hi: 'ईंधन' },
  'Fuel Type': { en: 'Fuel Type', ta: 'எரிபொருள் வகை', hi: 'ईंधन प्रकार' },
  'Ownership': { en: 'Ownership', ta: 'உரிமை வகை', hi: 'स्वामित्व' },
  'Own': { en: 'Own', ta: 'சொந்தம்', hi: 'स्वयं' },
  'Rental': { en: 'Rental', ta: 'வாடகை', hi: 'किराया' },
  'Lease': { en: 'Lease', ta: 'குத்தகை', hi: 'लीज' },
  'Driver': { en: 'Driver', ta: 'ஓட்டுநர்', hi: 'ड्राइवर' },
  'Driver / Operator': { en: 'Driver / Operator', ta: 'ஓட்டுநர் / இயக்குநர்', hi: 'ड्राइवर / ऑपरेटर' },
  'Job': { en: 'Job', ta: 'பணி', hi: 'कार्य' },
  'Job Key': { en: 'Job Key', ta: 'பணி குறியீடு', hi: 'कार्य कुंजी' },
  'Client': { en: 'Client', ta: 'வாடிக்கையாளர்', hi: 'ग्राहक' },
  'Amount': { en: 'Amount', ta: 'தொகை', hi: 'राशि' },
  'Total Amount': { en: 'Total Amount', ta: 'மொத்த தொகை', hi: 'कुल राशि' },
  'Payment Mode': { en: 'Payment Mode', ta: 'பணம் செலுத்தும் முறை', hi: 'भुगतान का तरीका' },
  'Expense Date': { en: 'Expense Date', ta: 'செலவு தேதி', hi: 'खर्च की तारीख' },
  'Service Date': { en: 'Service Date', ta: 'சேவை தேதி', hi: 'सर्विस की तारीख' },
  'Vendor Name': { en: 'Vendor Name', ta: 'விற்பனையாளர் பெயர்', hi: 'विक्रेता का नाम' },
  'Apply Dates': { en: 'Apply Dates', ta: 'தேதிகளைப் பயன்படுத்து', hi: 'तिथियां लागू करें' },

  // Status & Common Columns
  'Active': { en: 'Active', ta: 'செயலில்', hi: 'सक्रिय' },
  'Inactive': { en: 'Inactive', ta: 'செயலற்றது', hi: 'निष्क्रिय' },
  'Deleted': { en: 'Deleted', ta: 'நீக்கப்பட்டது', hi: 'हटाया गया' },
  'Available': { en: 'Available', ta: 'கிடைக்கிறது', hi: 'उपलब्ध' },
  'Assigned': { en: 'Assigned', ta: 'ஒதுக்கப்பட்டது', hi: 'आवंटित' },
  'Completed': { en: 'Completed', ta: 'முடிந்தது', hi: 'पूर्ण' },
  'Pending': { en: 'Pending', ta: 'நிலுவையில்', hi: 'लंबित' },
  'In Progress': { en: 'In Progress', ta: 'நடைபெறுகிறது', hi: 'प्रगति में' },
  'Planned': { en: 'Planned', ta: 'திட்டமிடப்பட்டது', hi: 'नियोजित' },
  'Cancelled': { en: 'Cancelled', ta: 'ரத்து செய்யப்பட்டது', hi: 'रद्द' },
  'Paid': { en: 'Paid', ta: 'செலுத்தப்பட்டது', hi: 'भुगतान किया' },
  'Partial': { en: 'Partial', ta: 'பகுதி', hi: 'आंशिक' },
  'Unpaid': { en: 'Unpaid', ta: 'செலுத்தப்படாதது', hi: 'अवैतनिक' },
  'Fully Paid': { en: 'Fully Paid', ta: 'முழுவதும் செலுத்தப்பட்டது', hi: 'पूर्ण भुगतान' },
  'Partially Paid': { en: 'Partially Paid', ta: 'பகுதி செலுத்தப்பட்டது', hi: 'आंशिक भुगतान' },
  'Status': { en: 'Status', ta: 'நிலை', hi: 'स्थिति' },
  'Scope': { en: 'Scope', ta: 'எல்லை', hi: 'दायरा' },
  'Name': { en: 'Name', ta: 'பெயர்', hi: 'नाम' },
  'Description': { en: 'Description', ta: 'விளக்கம்', hi: 'विवरण' },

  // Audit Logs Tabs & Access
  'Audit & System Logs': { en: 'Audit & System Logs', ta: 'தணிக்கை & கணினி பதிவுகள்', hi: 'ऑडिट और सिस्टम लॉग' },
  'Audit Trail & Error Logs': { en: 'Audit Trail & Error Logs', ta: 'தணிக்கை & பிழை பதிவுகள்', hi: 'ऑडिट ट्रेल और त्रुटि लॉग' },
  'Data Audits': { en: 'Data Audits', ta: 'தரவு தணிக்கை', hi: 'डेटा ऑडिट' },
  'Error Logs': { en: 'Error Logs', ta: 'பிழை பதிவுகள்', hi: 'त्रुटि लॉग' },
  'UI Error Cache': { en: 'UI Error Cache', ta: 'UI பிழை தற்காலிக சேமிப்பு', hi: 'UI त्रुटि कैश' },
  'Login History': { en: 'Login History', ta: 'உள்நுழைவு வரலாறு', hi: 'लॉगिन इतिहास' },
  'Table Catalog': { en: 'Table Catalog', ta: 'அட்டவணை பட்டியல்', hi: 'तालिका सूची' },
  'Tracked Tables': { en: 'Tracked Tables', ta: 'கண்காணிக்கப்படும் அட்டவணைகள்', hi: 'ट्रैक की गई तालिकाएँ' },
  'Table': { en: 'Table', ta: 'அட்டவணை', hi: 'तालिका' },
  'Table Name': { en: 'Table Name', ta: 'அட்டவணை பெயர்', hi: 'तालिका का नाम' },
  'Record ID': { en: 'Record ID', ta: 'பதிவு எண்', hi: 'रिकॉर्ड आईडी' },
  'Action': { en: 'Action', ta: 'செயல்', hi: 'कार्रवाई' },
  'Changed Columns': { en: 'Changed Columns', ta: 'மாற்றப்பட்ட நெடுவரிசைகள்', hi: 'बदले गए कॉलम' },
  'Old Values': { en: 'Old Values', ta: 'பழைய மதிப்புகள்', hi: 'पुराने मान' },
  'New Values': { en: 'New Values', ta: 'புதிய மதிப்புகள்', hi: 'नए मान' },
  'Timestamp': { en: 'Timestamp', ta: 'நேர முத்திரை', hi: 'समय' },
  'Tenant': { en: 'Tenant', ta: 'நிறுவனம்', hi: 'टेनेंट' },

  // Public / Auth
  'Sign In': { en: 'Sign In', ta: 'உள்நுழைக', hi: 'साइन इन' },
  'Sign In to Workspace': { en: 'Sign In to Workspace', ta: 'பணியிடத்தில் உள்நுழைக', hi: 'कार्यक्षेत्र में साइन इन करें' },
  'Workspace Sign In': { en: 'Workspace Sign In', ta: 'பணியிட உள்நுழைவு', hi: 'कार्यक्षेत्र साइन इन' },
  'Access your fleet portal': { en: 'Access your fleet portal', ta: 'உங்கள் வாகன தளத்தை அணுகவும்', hi: 'अपने बेड़े पोर्टल तक पहुँचें' },
  'Email Address': { en: 'Email Address', ta: 'மின்னஞ்சல் முகவரி', hi: 'ईमेल पता' },
  'Password': { en: 'Password', ta: 'கடவுச்சொல்', hi: 'पासवर्ड' },
  'Forgot password?': { en: 'Forgot password?', ta: 'கடவுச்சொல் மறந்துவிட்டதா?', hi: 'पासवर्ड भूल गए?' },
  'Reset Password': { en: 'Reset Password', ta: 'கடவுச்சொல் மீட்டமை', hi: 'पासवर्ड रीसेट' },
  'Register Organization': { en: 'Register Organization', ta: 'நிறுவனத்தைப் பதிவு செய்க', hi: 'संगठन पंजीकृत करें' },
  'Create organization →': { en: 'Create organization →', ta: 'நிறுவனத்தை உருவாக்கு →', hi: 'संगठन बनाएं →' },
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

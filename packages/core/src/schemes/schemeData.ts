import { GovScheme } from '../types';

export const OFFICIAL_GOV_SCHEMES: GovScheme[] = [
  {
    id: 'pm-kisan',
    nameEn: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    nameTa: 'பி.எம். கிசான் (பிரதம மந்திரி கிசான் சம்மான் நிதி)',
    taglineEn: '₹6,000 per year income support in 3 equal installments',
    taglineTa: 'ஆண்டுக்கு ₹6,000 மூன்று தவணைகளில் நேரடி வங்கி உதவி',
    descriptionEn:
      'A Central Sector scheme with 100% funding from Government of India providing income support to all landholding farmer families across the country.',
    descriptionTa:
      'இந்திய அரசால் 100% நிதி அளிக்கப்படும் திட்டம். நிலம் வைத்துள்ள அனைத்து உழவர் குடும்பங்களுக்கும் நிதி உதவி வழங்கப்படுகிறது.',
    benefitsEn:
      '₹6,000 per year transferred directly to bank accounts linked with Aadhaar in three 4-monthly installments of ₹2,000.',
    benefitsTa:
      'ஆண்டுதோறும் 4 மாதங்களுக்கு ஒருமுறை ₹2,000 வீதம் மொத்தம் ₹6,000 நேரடியாக ஆதார் இணைக்கப்பட்ட வங்கிக் கணக்கில் செலுத்தப்படுகிறது.',
    eligibilityEn: [
      'Small and marginal landholding farmer families with cultivable land in their names.',
      'Mandatory e-KYC (Aadhaar OTP or biometric facial recognition via PM-KISAN app).',
      'Excludes institutional landholders, constitutional post holders, serving/retired government employees, and income tax payees.',
    ],
    eligibilityTa: [
      'தங்கள் பெயரில் சாகுபடி நிலம் வைத்துள்ள உழவர் குடும்பங்கள்.',
      'கட்டாய e-KYC (ஆதார் OTP அல்லது PM-KISAN செயலி மூலம் முக அங்கீகாரம்).',
      'அரசு ஊழியர்கள், வருமான வரி செலுத்துவோர் மற்றும் நிறுவன நில உரிமையாளர்களுக்கு விதிவிலக்கு உண்டு.',
    ],
    howToApplyEn:
      'Apply online at pmkisan.gov.in (New Farmer Registration) or via local Village Administrative Officer (VAO) / Common Service Centre (CSC) with land patta and Aadhaar-linked bank passbook.',
    howToApplyTa:
      'pmkisan.gov.in இணையதளம் வழியாக அல்லது கிராம நிர்வாக அலுவலர் (VAO) / பொது சேவை மையம் (CSC) மூலம் பட்டா மற்றும் ஆதார் ஆவணங்களுடன் விண்ணப்பிக்கலாம்.',
    helpline: '155261 / 1800-115-526 (Toll Free), 011-24300606',
    officialUrl: 'https://pmkisan.gov.in',
    category: 'financial',
    lastUpdated: '2026-11-25',
    sourceUrl: 'https://pmkisan.gov.in',
    accessedDate: '2026-11-25',
  },
  {
    id: 'pmfby',
    nameEn: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
    nameTa: 'பிரதம மந்திரி பயிர் காப்பீட்டுத் திட்டம் (PMFBY)',
    taglineEn: 'Comprehensive crop insurance at lowest farmer premium (1.5% - 2%)',
    taglineTa: 'குறைந்த பிரீமியத்தில் விரிவான பயிர் இழப்பீட்டு காப்பீடு (1.5% - 2%)',
    descriptionEn:
      'Government of India sponsored crop insurance providing financial support against non-preventable natural risks from pre-sowing to post-harvest.',
    descriptionTa:
      'விதைப்பு முதல் அறுவடை வரை இயற்கை சீற்றங்கள், பூச்சி தாக்குதல் மற்றும் எதிர்பாராத இழப்புகளுக்கு பாதுகாப்பு அளிக்கும் மத்திய-மாநில அரசு காப்பீட்டுத் திட்டம்.',
    benefitsEn:
      'Farmer pays only 2% premium for Kharif crops, 1.5% for Rabi crops, and 5% for annual commercial/horticultural crops. Balance subsidized by Central & State governments. Claim intimation within 72 hrs of localized calamity.',
    benefitsTa:
      'காரீப் பயிர்களுக்கு 2%, ரபி பயிர்களுக்கு 1.5%, தோட்டக்கலை பயிர்களுக்கு 5% மட்டுமே பிரீமியம். மீதித் தொகையை அரசே ஏற்கும். வெள்ளம் அல்லது வறட்சி ஏற்பட்டால் 72 மணி நேரத்திற்குள் தெரிவிக்க வேண்டும்.',
    eligibilityEn: [
      'All farmers growing notified crops in notified insurance units (both loanee and non-loanee farmers).',
      'Sharecroppers and tenant farmers eligible with tenancy proof / self-declaration.',
    ],
    eligibilityTa: [
      'அறிவிக்கப்பட்ட பகுதிகளில் பயிரிடும் அனைத்து உழவர்கள் (கடன் பெற்றோர் & கடன் பெறாதோர்).',
      'குத்தகை விவசாயிகளும் கிராம சான்றிதழ் சமர்ப்பித்து பயன்பெறலாம்.',
    ],
    howToApplyEn:
      'Enroll at pmfby.gov.in or through rural bank branches, PACS, or nearest CSC before the seasonal cut-off date with land record (Adangal / Chitta) and sowing certificate.',
    howToApplyTa:
      'pmfby.gov.in இணையதளம், தொடக்க வேளாண் கூட்டுறவு வங்கி (PACS) அல்லது இ-சேவை மையம் மூலம் அடங்கல் மற்றும் விதைப்பு சான்றிதழுடன் பதிவு செய்யலாம்.',
    helpline: '14447 (Krishi Rakshak Helpline, 24x7 Toll Free) / WhatsApp: +91-7065514447',
    officialUrl: 'https://pmfby.gov.in',
    category: 'insurance',
    lastUpdated: '2026-11-25',
    sourceUrl: 'https://pmfby.gov.in',
    accessedDate: '2026-11-25',
  },
  {
    id: 'soil-health-card',
    nameEn: 'Soil Health Card Scheme (SHC)',
    nameTa: 'மண் வள அட்டை திட்டம் (Soil Health Card)',
    taglineEn: 'Free soil testing & tailored fertilizer dose advice',
    taglineTa: 'இலவச மண் பரிசோதனை மற்றும் சரியான உர அளவு பரிந்துரை',
    descriptionEn:
      'Ministry of Agriculture & Farmers Welfare program issuing soil health cards containing status of 12 nutrients with customized dosage guidance to reduce input costs.',
    descriptionTa:
      'மண்ணின் 12 ஊட்டச்சத்துக்களை ஆய்வு செய்து, பயிருக்கு தேவையான சரியான உர அளவை பரிந்துரைக்கும் மத்திய அரசு திட்டம்.',
    benefitsEn:
      'Analysis of N, P, K, Secondary (S), Micronutrients (Zn, Fe, Cu, Mn, Bo), and Physical parameters (pH, EC, OC). Helps prevent excessive fertilizer use and restores soil biology.',
    benefitsTa:
      'தழை, மணி, சாம்பல் மற்றும் நுண்ணூட்டச்சத்துக்கள் (துத்தநாகம், இரும்பு, போரான்) அளவு கண்டறியப்பட்டு உழவர்களுக்கு வழங்கப்படுகிறது. அதிக உரச்செலவை மிச்சப்படுத்துகிறது.',
    eligibilityEn: ['All agricultural landholders in India. Testing is conducted periodically (cycle every 3 years).'],
    eligibilityTa: ['இந்தியாவில் உள்ள அனைத்து வேளாண் நில உரிமையாளர்களும் பயன்பெறலாம்.'],
    howToApplyEn:
      'Contact the local Assistant Director of Agriculture (ADA) office, Agril Extension Officer (AEO), or collect soil sample as instructed and submit to district Soil Testing Laboratory (STL).',
    howToApplyTa:
      'வட்டார வேளாண்மை உதவி இயக்குநர் அலுவலகம் அல்லது வட்டார மண் பரிசோதனை நிலையத்தை அணுகி மண் மாதிரியை வழங்கலாம்.',
    helpline: '1800-180-1551 (Kisan Call Centre)',
    officialUrl: 'https://soilhealth.dac.gov.in',
    category: 'inputs',
    lastUpdated: '2026-11-25',
    sourceUrl: 'https://soilhealth.dac.gov.in',
    accessedDate: '2026-11-25',
  },
  {
    id: 'kcc',
    nameEn: 'Kisan Credit Card (KCC)',
    nameTa: 'கிசான் கிரெடிட் கார்டு (KCC உழவர் கடன் அட்டை)',
    taglineEn: 'Cultivation credit at 4% effective interest (with prompt repayment)',
    taglineTa: 'நேரத்திற்கு திருப்பிச் செலுத்தினால் வெறும் 4% வட்டியில் சாகுபடி கடன்',
    descriptionEn:
      'NABARD and RBI institutional credit mechanism providing timely and affordable short-term credit for crop cultivation, post-harvest expenses, and farm asset maintenance.',
    descriptionTa:
      'விவசாயிகளுக்கு குறைந்த வட்டியில் உரிய நேரத்தில் சாகுபடி கடன் வழங்கும் மத்திய அரசு திட்டம்.',
    benefitsEn:
      'Base interest rate 7%. With Government of India 3% Prompt Repayment Incentive (PRI), effective rate is only 4% p.a. for loans up to ₹3,00,000. Collateral-free limit up to ₹1,60,000 (relaxed to ₹2,00,000).',
    benefitsTa:
      'அடிப்படை வட்டி 7%. குறித்த காலத்தில் கடன் செலுத்தினால் 3% மானியம் அளிக்கப்பட்டு, ₹3 லட்சம் வரை 4% வட்டியில் கடன் கிடைக்கும். ₹1.6 லட்சம் வரை பிணையில்லா கடன்.',
    eligibilityEn: [
      'Owner cultivators, tenant farmers, oral lessees, sharecroppers.',
      'Self Help Groups (SHGs) or Joint Liability Groups (JLGs) of farmers.',
    ],
    eligibilityTa: [
      'நில உரிமையாளர்கள், குத்தகைதாரர்கள், பங்கு உழவர்கள் மற்றும் சுய உதவிக் குழுக்கள்.',
    ],
    howToApplyEn:
      'Submit simplified one-page KCC form at any Commercial Bank, Regional Rural Bank (RRB), or Cooperative Bank with land records and ID proof.',
    howToApplyTa:
      'அருகிலுள்ள பொதுத்துறை வங்கி, கிராம வங்கி அல்லது தொடக்க வேளாண் கூட்டுறவு வங்கியில் நில ஆவணங்களுடன் ஒரு பக்க விண்ணப்பத்தை சமர்ப்பிக்கலாம்.',
    helpline: '1800-180-1551 / Contact nearest bank branch',
    officialUrl: 'https://www.nabard.org',
    category: 'credit',
    lastUpdated: '2026-11-25',
    sourceUrl: 'https://www.nabard.org',
    accessedDate: '2026-11-25',
  },
  {
    id: 'tn-uzhavan',
    nameEn: 'Tamil Nadu Uzhavan App & Agritech Services',
    nameTa: 'தமிழ்நாடு உழவன் செயலி & வேளாண் திட்டங்கள்',
    taglineEn: 'Custom machinery hiring, seed/fertilizer stock & mandi rates',
    taglineTa: 'வாடகை இயந்திரங்கள், விதை/உர இருப்பு மற்றும் நேரடி உழவர் சந்தை விலை',
    descriptionEn:
      'Official digital portal by Department of Agriculture & Farmers Welfare, Government of Tamil Nadu, integrating 22+ agricultural services into one interface.',
    descriptionTa:
      'தமிழ்நாடு அரசு வேளாண்மை மற்றும் உழவர் நலத்துறையின் அதிகாரப்பூர்வ ஒருங்கிணைந்த சேவை தளம்.',
    benefitsEn:
      'Book custom farm machinery (tractors, harvesters) at subsidized rates, check real-time seed/fertilizer availability at Agricultural Extension Centres (AEC), and check daily mandi prices.',
    benefitsTa:
      'குறைந்த வாடகையில் டிராக்டர், அறுவடை இயந்திரங்கள் முன்பதிவு; வேளாண் விரிவாக்க மையங்களில் உரம்/விதை இருப்பு விவரம்; தினசரி உழவர் சந்தை காய்கறி விலை நிலவரம்.',
    eligibilityEn: ['Farmers cultivating in Tamil Nadu with Aadhaar registration in Uzhavan database.'],
    eligibilityTa: ['தமிழ்நாட்டில் சாகுபடி செய்யும் ஆதார் பதிவு பெற்ற அனைத்து உழவர்களும்.'],
    howToApplyEn:
      'Download Uzhavan app from Google Play Store or visit nearest Agricultural Extension Centre / Block ADA Office.',
    howToApplyTa:
      'கூகுள் ப்ளே ஸ்டோரிலிருந்து உழவன் செயலியை பதிவிறக்கம் செய்து பதிவு செய்யலாம் அல்லது வட்டார வேளாண் விரிவாக்க மையத்தை அணுகலாம்.',
    helpline: '044-28524894 (Directorate of Agriculture, Chepauk, Chennai)',
    officialUrl: 'https://agritech.tnau.ac.in',
    category: 'state',
    lastUpdated: '2026-11-25',
    sourceUrl: 'https://agritech.tnau.ac.in',
    accessedDate: '2026-11-25',
  },
];

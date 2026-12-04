export interface AssistedServiceItem {
  id: 'passport' | 'pan-card' | 'online-jobs' | 'epfo';
  categoryBadge: string;
  serviceTypeLabel: 'Assisted Service';
  title: string;
  subtitle: string;
  description: string;
  secondaryDescription?: string;
  features: string[];
  imageUrl: string;
  imageAlt: string;
  imageFit: 'cover' | 'contain';
  whatsappMessage: string;
  complianceNote?: string;
}

/**
 * Central store phone & WhatsApp contact configuration.
 * Official shop phone number: 7386480520 (WhatsApp configuration preserved).
 */
export const SHOP_CONTACT = {
  phoneDisplay: '7386480520',
  callHref: 'tel:+917386480520',
  openingHours: 'Mon – Sat: 7:30 AM – 10:30 PM | Sun: 9:30 AM – 10:30 PM',
  whatsappDigits: '919845012345',
  generalWhatsappMessage:
    'Hello Maa Tarini Stationery & Book House, I need assistance with Government & Online Services. Please share the details.',
};

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SHOP_CONTACT.whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export const ASSISTED_SERVICES: AssistedServiceItem[] = [
  {
    id: 'passport',
    categoryBadge: 'Fresh & Renewal',
    serviceTypeLabel: 'Assisted Service',
    title: 'Passport Applications',
    subtitle: 'Passport Seva Kendra (PSK) & Post Office PSK Filing',
    description:
      'Complete end-to-end guidance and online filing assistance for Fresh Indian Passports, Renewal / Re-issue, Tatkaal emergency processing, Minor passports, and Name/Address corrections through the official Passport Seva portal.',
    secondaryDescription:
      'We assist with document verification, fee payment guidance and appointment slot booking at PSK Begumpet, PSK Ameerpet, PSK Tolichowki or nearby Post Office PSK (POPSK) centres.',
    features: [
      'Fresh / New Passport applications.',
      'Passport Renewal / Re-issue.',
      'Tatkaal application assistance.',
      'Minor passport applications.',
      'Name / Address correction guidance.',
      'Document checklist assistance.',
      'Appointment booking guidance.',
      'Application Receipt (ARN) printout.',
    ],
    imageUrl: '/images/services/passport-services.png',
    imageAlt: 'Indian Passport held for Passport Seva application assistance',
    imageFit: 'cover',
    whatsappMessage:
      'Hello Maa Tarini Stationery & Book House, I need assistance with Passport Applications. Please share the details.',
  },
  {
    id: 'pan-card',
    categoryBadge: 'PAN & Tax Documentation',
    serviceTypeLabel: 'Assisted Service',
    title: 'PAN Card Applications',
    subtitle: 'New PAN, Corrections & Reprint Assistance',
    description:
      'Get convenient assistance with PAN card applications, corrections and related documentation.',
    features: [
      'New PAN application assistance.',
      'PAN card correction and update assistance.',
      'Name correction guidance.',
      'Date of birth correction guidance.',
      'Address and other detail corrections where supported.',
      'Lost or damaged PAN reprint assistance.',
      'Document preparation and verification.',
      'Application submission guidance.',
      'Application status assistance.',
    ],
    imageUrl: '/images/services/pan-card-services.png',
    imageAlt: 'PAN card application and correction assistance on laptop',
    imageFit: 'cover',
    whatsappMessage:
      'Hello Maa Tarini Stationery & Book House, I need assistance with PAN Card Applications. Please share the details.',
    complianceNote:
      'Independent assisted filing through official Protean eGov / UTIITSL PAN channels (Form 49A for Indian citizens/residents; Form 49AA for foreign citizens where eligible). We are not an authorized government agency and cannot promise instant issuance or guarantee approval.',
  },
  {
    id: 'online-jobs',
    categoryBadge: 'Central & State Exams',
    serviceTypeLabel: 'Assisted Service',
    title: 'Online Job Applications',
    subtitle: 'Government & Public Sector Job Application Filing',
    description:
      'Hassle-free and accurate online form-filling assistance for Central and State government recruitment examinations.',
    features: [
      'UPSC applications.',
      'SSC CGL / CHSL / MTS applications.',
      'TSPSC applications.',
      'Railway RRB applications.',
      'Banking IBPS / SBI applications.',
      'Police recruitment applications.',
      'Postal recruitment applications.',
      'Defence recruitment applications.',
      'Photo and signature cropping and resizing.',
      'Certificate scanning and upload verification.',
      'Hall ticket downloads.',
      'Application and payment challan printouts.',
    ],
    imageUrl: '/images/services/job-application-services.png',
    imageAlt: 'Candidates receiving Central and State government job application filing assistance',
    imageFit: 'cover',
    whatsappMessage:
      'Hello Maa Tarini Stationery & Book House, I need assistance with Online Job Applications. Please share the details.',
  },
  {
    id: 'epfo',
    categoryBadge: 'PF & UAN Support',
    serviceTypeLabel: 'Assisted Service',
    title: 'EPFO Services',
    subtitle: "Complete Employees' Provident Fund Assistance",
    description:
      'Online assistance for salaried employees and private-sector workers with EPFO-related documentation and member services.',
    features: [
      'UAN generation and activation assistance.',
      'Password recovery guidance.',
      'Aadhaar, PAN and Bank KYC update assistance.',
      'EPF passbook download assistance.',
      'PF balance checking guidance.',
      'PF withdrawal claim assistance.',
      'Form 19 assistance.',
      'Form 10C assistance.',
      'Form 31 advance claim assistance.',
      'PF transfer between companies.',
    ],
    imageUrl: '/images/services/epfo-services.png',
    imageAlt: 'EPFO and UMANG app workflow guide for checking PF balance and passbook',
    imageFit: 'contain',
    whatsappMessage:
      'Hello Maa Tarini Stationery & Book House, I need assistance with EPFO Services. Please share the details.',
    complianceNote:
      'The displayed UMANG / EPFO workflow graphic is for general visual reference only and portal steps may change over time. Please refer to official EPFO / UMANG portals for current procedures.',
  },
];

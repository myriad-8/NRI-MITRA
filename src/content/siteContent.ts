import type { AreaName, ImageSlotSpec, ServiceKey, TimeSlot } from '../types/booking';

export const SITE_INFO = {
  brandName: 'NRI Mitra',
  tagline: 'Verified, trained local help for NRI families',
  areasLabel: 'Khammam · Kothagudem · Palwancha',
  areas: ['Khammam', 'Kothagudem', 'Palwancha'] as AreaName[],
  phoneDisplay: '+91 93467 88188',
  whatsappHref: 'https://wa.me/919346788188',
  upiId: '9347524217-2@ybl',
  upiPayeeName: 'NRI Mitra',
  supportHours: 'Monday to Sunday, 8:00 AM to 8:00 PM IST',
  email: 'sahithikrishna040307@gmail.com',
  pricingFootnotes: [
    'Government fees, hospital bills, lab test charges, and courier postage are extra, at actuals.',
    'Extra time beyond your booked hours is billed at the fixed hourly rate, and we always inform you before charging extra hours.',
  ],
};

export const IMAGE_SLOTS: Record<string, ImageSlotSpec> = {
  heroVeranda: {
    id: 'hero-veranda',
    label: 'Hero Family Veranda Photo',
    src: '/src/assets/images/hero_home_veranda_1797171184119.jpg',
    alt: 'Sunlit veranda of a South Indian family home with carved teakwood doors, a cane armchair, brass lamp, and potted garden plants.',
    aspectRatio: '4/3',
    recommendedSize: '1200 x 900 px (4:3)',
    placement: 'Home page hero visual frame',
  },
  landMonitoring: {
    id: 'service-land',
    label: 'Land and Property Monitoring Photo',
    src: '/src/assets/images/service_land_monitoring_1797169679580.jpg',
    alt: 'Residential plot with clear granite boundary pillars and palms under bright morning skies in Telangana.',
    aspectRatio: '4/3',
    recommendedSize: '800 x 600 px (4:3)',
    placement: 'Services grid & Land monitoring detail page',
  },
  govAssistance: {
    id: 'service-gov',
    label: 'Government Assistance Photo',
    src: '/src/assets/images/service_government_paperwork_1797169679397.jpg',
    alt: 'Neatly organized property folders, municipal receipts, reading glasses, and a pen on a sunlit teak desk.',
    aspectRatio: '4/3',
    recommendedSize: '800 x 600 px (4:3)',
    placement: 'Services grid & Government assistance detail page',
  },
  medAssistance: {
    id: 'service-med',
    label: 'Medical Assistance Photo',
    src: '/src/assets/images/service_medical_companion_1797169680988.jpg',
    alt: 'A local helper sitting calmly beside an elderly father in a sunlit hospital outpatient waiting hall.',
    aspectRatio: '4/3',
    recommendedSize: '800 x 600 px (4:3)',
    placement: 'Services grid & Medical assistance detail page',
  },
  visaAssistance: {
    id: 'service-visa',
    label: 'Visa and Passport Assistance Photo',
    src: '/src/assets/images/service_visa_passport_1797169681152.jpg',
    alt: 'Passport, organized travel document folders, and a sealed express envelope on a linen desk.',
    aspectRatio: '4/3',
    recommendedSize: '800 x 600 px (4:3)',
    placement: 'Services grid & Visa and passport detail page',
  },
  specialRequest: {
    id: 'service-spec',
    label: 'Special Request Household Help Photo',
    src: '/src/assets/images/special_household_support_1797171183407.jpg',
    alt: 'House keys with a brass tag, linen folder, maintenance checklist notebook, and brass pen arranged on a sunlit teakwood table.',
    aspectRatio: '4/3',
    recommendedSize: '800 x 600 px (4:3)',
    placement: 'Services grid & Special request detail page',
  },
  aboutCommunity: {
    id: 'about-community',
    label: 'About Us Local Support Photo',
    src: '/src/assets/images/service_medical_companion_1797169680988.jpg',
    alt: 'Attentive trained helper supporting an elderly parent during an appointment.',
    aspectRatio: '16/9',
    recommendedSize: '1280 x 720 px (16:9)',
    placement: 'About us editorial banner',
  },
};

export type ServiceContent = {
  key: ServiceKey;
  title: string;
  shortTitle: string;
  tagline: string;
  summary: string;
  imageSlot: ImageSlotSpec;
  disclaimer?: string;
  included: string[];
  neededFromYou: string[];
  whatYouReceive: string[];
  faqs: Array<{ q: string; a: string }>;
};

export const SERVICES_CONTENT: Record<ServiceKey, ServiceContent> = {
  land: {
    key: 'land',
    title: 'Land and property monitoring',
    shortTitle: 'Land & Property',
    tagline: 'On-ground inspection of plots, farmland, and unoccupied homes.',
    summary:
      'A local helper visits your plot, agricultural land, or house in person, verifies boundary stones, checks municipal or panchayat tax status, and sends timestamped photos and video.',
    imageSlot: IMAGE_SLOTS.landMonitoring,
    included: [
      'Physical site visit to your plot, agricultural parcel, or house in Khammam, Kothagudem, or Palwancha.',
      'Visual check of fencing, compound walls, boundary stones, and neighbouring activity for signs of encroachment.',
      'Verification of property tax, electricity bill, or municipal dues at the local office or MeeSeva counter when requested.',
      'Clear walkthrough video and wide-angle plus corner photos shared directly on WhatsApp.',
    ],
    neededFromYou: [
      'Survey number, plot number, or house assessment number.',
      'Approximate size and clear Google Maps pin or local landmark directions.',
      'Whether a local relative or neighbour will meet us, or if the plot is open for external inspection.',
    ],
    whatYouReceive: [
      'Timestamped wide and corner photographs of the site and perimeter.',
      'A short continuous walkthrough video with clear narration.',
      'Written notes on boundary condition, gate locks, vegetation growth, and any tax receipts collected.',
    ],
    faqs: [
      {
        q: 'Can you inspect agricultural land outside town limits?',
        a: 'Yes, we cover agricultural parcels around Khammam, Kothagudem, and Palwancha. Share the mandal, village name, and survey number while booking so we plan travel time accurately.',
      },
      {
        q: 'What if the property needs a municipal tax payment?',
        a: 'Our helper can check the pending amount and submit payment at the counter once you approve the exact receipt figure. Government dues are paid at actuals.',
      },
      {
        q: 'Can I book recurring quarterly visits?',
        a: 'Yes. Select quarterly or monthly in the booking form and we will remind you before each scheduled check.',
      },
    ],
  },
  gov: {
    key: 'gov',
    title: 'Government assistance',
    shortTitle: 'Government Assistance',
    tagline: 'MeeSeva, municipal, revenue, and pension paperwork support.',
    summary:
      'Patient, organized in-person help at MeeSeva, MRO, municipal, or bank counters for certificates, mutations, pension life certificates, and Aadhaar updates.',
    imageSlot: IMAGE_SLOTS.govAssistance,
    included: [
      'Accompanying your parent to MeeSeva, Tahsildar (MRO), municipal, sub-registrar, or bank offices.',
      'Collecting application checklists, submitting forms, and tracking acknowledgement numbers.',
      'Assistance for income, caste, residence, birth or death certificates, mutation follow-ups, pension paperwork, and Aadhaar update visits.',
      'Clear, patient communication with both your parents and office staff so nothing is rushed.',
    ],
    neededFromYou: [
      'Type of certificate, update, or municipal request required.',
      'Copies or photos of existing IDs, ration card, passbook, or previous receipts available with your family.',
      'Whether your parent needs to attend in person for biometrics or signatures.',
    ],
    whatYouReceive: [
      'Copy or photo of the official MeeSeva / office acknowledgement slip on the same day.',
      'Live status updates on WhatsApp during and after the office visit.',
      'Handover of issued physical certificates to your family or safe dispatch by courier if requested.',
    ],
    faqs: [
      {
        q: 'Are government application fees included in the NRI Mitra price?',
        a: 'No. Our hourly fee covers the local helper’s time and travel. Official MeeSeva, stamp, or municipal challan fees are billed strictly at actuals with receipts.',
      },
      {
        q: 'Do my parents have to stand in long queues alone?',
        a: 'No. Our helper arrives ahead of or alongside your parent, organizes forms and copies beforehand, and helps with seating and counter coordination.',
      },
      {
        q: 'Can you help if my parent is unable to read English forms?',
        a: 'Yes. All our trained helpers explain every form line calmly to your parent in clear everyday language before anything is signed.',
      },
    ],
  },
  med: {
    key: 'med',
    title: 'Medical assistance',
    shortTitle: 'Medical Assistance',
    tagline: 'Respectful hospital accompaniment, lab runs, and pharmacy errands.',
    summary:
      'A calm, trained companion stays with your parents at clinics, diagnostic labs, and hospitals—helping with registration, queues, reports, and medicine pickup.',
    imageSlot: IMAGE_SLOTS.medAssistance,
    disclaimer:
      'Important notice: NRI Mitra is not a medical provider and does not give medical advice. Our helpers provide non-clinical accompaniment, transport coordination, queue assistance, and medicine pickup only.',
    included: [
      'Meeting your parent at home with our arrival code and accompanying them to the hospital or diagnostic lab.',
      'Handling OP registration, billing queues, diagnostic sample coordination, and wheelchair assistance inside the facility.',
      'Staying beside your parent while waiting and helping connect you by phone or video during the doctor consultation if you wish.',
      'Collecting lab reports and purchasing prescribed medicines from the pharmacy and handing them over safely at home.',
    ],
    neededFromYou: [
      'Patient’s name, age, mobility level, and preferred hospital or diagnostic centre.',
      'Existing prescription, health card, or previous test file location at home.',
      'Instructions on whether you want to join the doctor visit over a WhatsApp call.',
    ],
    whatYouReceive: [
      'Message confirmation as soon as the helper reaches your parent’s doorstep and again when they reach home.',
      'Clear photographs of new prescriptions, diagnostic reports, and itemized pharmacy or hospital bills.',
      'Calm, patient care for your parent without rushing them through appointments.',
    ],
    faqs: [
      {
        q: 'Does NRI Mitra provide nurses, injections, or medical advice?',
        a: 'No. NRI Mitra is not a medical provider and does not give medical advice, nursing care, or clinical decisions. We provide reliable local accompaniment and errand support.',
      },
      {
        q: 'Can the helper stay for a full morning health checkup?',
        a: 'Yes. The medical package includes 3 hours, and you can book up to 8 hours in advance. If an appointment runs longer, we inform you before adding extra hours.',
      },
      {
        q: 'How are hospital bills or medicine costs paid?',
        a: 'Hospital fees, lab charges, and pharmacy bills are at actuals—either paid directly by your family at the counter or reimbursed with original receipts.',
      },
    ],
  },
  visa: {
    key: 'visa',
    title: 'Visa and passport assistance',
    shortTitle: 'Visa & Passport',
    tagline: 'Passport renewal, OCI, PCC, document attestation, and courier support.',
    summary:
      'Organized local help for preparing document sets, accompanying parents for passport or PCC steps, notarization, attestation runs, and tracked domestic or international couriers.',
    imageSlot: IMAGE_SLOTS.visaAssistance,
    included: [
      'Helping parents gather, photocopy, and organize passport, OCI, PCC, or attestation paperwork in the right order.',
      'Local runs for notary, gazetted attestation, police verification follow-up, or travel-office submissions.',
      'Packing and dispatching completed documents via reliable courier with photo proof of the waybill.',
      'Coordination with you abroad over WhatsApp so missing signatures or pages are caught early.',
    ],
    neededFromYou: [
      'Exact service needed (passport renewal, OCI, PCC, attestation, or other) and current application stage.',
      'Checklist or appointment letter from the passport portal, VFS, or embassy.',
      'Recipient address if tracked courier dispatch is required.',
    ],
    whatYouReceive: [
      'Photos of prepared document bundles before submission or dispatch.',
      'Copy of notary, attestation, or courier tracking receipt immediately after the errand.',
      'Clear next-step update if any office requests an additional supporting record.',
    ],
    faqs: [
      {
        q: 'Can you help my parents prepare for a Passport Seva Kendra appointment?',
        a: 'Yes. We organize all original documents and self-attested copies in advance and accompany your parents to the centre entrance or waiting area.',
      },
      {
        q: 'Are courier and notary charges covered in the booking price?',
        a: 'No. Official passport fees, notary stamps, and domestic or international courier postage are billed at actuals against receipts.',
      },
      {
        q: 'Can you pick up documents from Khammam and courier them to Hyderabad or abroad?',
        a: 'Yes. We collect documents safely from your family’s home and share the sealed parcel photo and tracking number once dispatched.',
      },
    ],
  },
  spec: {
    key: 'spec',
    title: 'Special request',
    shortTitle: 'Special Request',
    tagline: 'Bank visits, utility bills, home repairs supervision, and family errands.',
    summary:
      'Every family has practical tasks that are hard to manage across time zones—supervising an electrician, checking a bank locker or KYC, setting up a phone, or delivering festival essentials.',
    imageSlot: IMAGE_SLOTS.specialRequest,
    included: [
      'Dedicated trained helper assigned for your specific household or family errand.',
      'Tasks such as bank KYC accompaniment, utility connection issues, supervising plumbers or AC technicians, or delivering groceries and festival items.',
      'Photo and WhatsApp updates at arrival, during the task, and upon completion.',
      'Respectful, unhurried interaction with elderly parents at home.',
    ],
    neededFromYou: [
      'A clear description of the task, who the helper will meet, and any vendor or bank details.',
      'Estimated hours needed (from 1 to 8 hours).',
      'Any specific timing constraints or house access instructions.',
    ],
    whatYouReceive: [
      'Arrival confirmation once the helper verifies the door arrival code with your family.',
      'Photos or short video showing completed work, repairs, or delivered items.',
      'Itemized receipts for any approved purchases or utility payments made at actuals.',
    ],
    faqs: [
      {
        q: 'What kinds of special requests can I book?',
        a: 'Supervising home maintenance, accompanying parents to the bank for KYC or life certificates, mobile/Wi-Fi setup at home, grocery or puja supply delivery, and bill resolution.',
      },
      {
        q: 'What if I am unsure how many hours the errand will take?',
        a: 'Start with 2 hours (our included base). If more time is required on the day, our coordinator calls or messages you first before adding extra hours.',
      },
      {
        q: 'Are there tasks you do not take up?',
        a: 'We do not handle cash lending, legal representation in court, clinical medical procedures, or any task that violates local laws.',
      },
    ],
  },
};

export const HOME_CONTENT = {
  seo: {
    title: 'NRI Mitra — Trusted Local Care & Property Help in Telangana',
    description:
      'Book verified, trained local helpers in Khammam, Kothagudem, and Palwancha for elderly parent support, land checks, government paperwork, and hospital visits.',
  },
  hero: {
    kicker: 'Khammam · Kothagudem · Palwancha',
    headline: 'Trusted hands back home when miles keep you away.',
    subheadline:
      'Book verified, trained local helpers to accompany your parents to hospitals, check your property, and handle government paperwork—with clear fixed pricing in INR.',
    primaryCta: 'Book a service',
    secondaryCta: 'Explore services',
    trustNote: 'Direct WhatsApp updates from arrival to completion.',
  },
  trustPoints: [
    {
      title: 'Trained helpers',
      description: 'Your parents are supported calmly by background-verified, trained local helpers.',
    },
    {
      title: 'Arrival code at the door',
      description: 'We share a unique verification code with you and your family before every home visit.',
    },
    {
      title: 'Privacy first',
      description: 'Personal documents, health notes, and property records are handled discreetly and never shared.',
    },
    {
      title: 'Fixed INR pricing',
      description: 'Clear hourly rates shown upfront before you book, with receipts for any official fees at actuals.',
    },
  ],
  howItWorks: {
    heading: 'How NRI Mitra works',
    subheading: 'Four straightforward steps from your home abroad to your family’s doorstep in Telangana.',
    steps: [
      {
        number: '01',
        title: 'Choose service and share details',
        description:
          'Select land monitoring, government help, medical accompaniment, visa support, or a special request, and tell us what your family needs.',
      },
      {
        number: '02',
        title: 'Pick date, slot, and hours',
        description:
          'Choose a morning, afternoon, or evening slot in Khammam, Kothagudem, or Palwancha and see the exact fixed INR price immediately.',
      },
      {
        number: '03',
        title: 'Pay by UPI with booking reference',
        description:
          'Complete payment using PhonePe, Google Pay, or any UPI app and submit your transaction ID so our coordinator confirms your visit.',
      },
      {
        number: '04',
        title: 'Verified visit and WhatsApp updates',
        description:
          'Your helper shares the arrival code at your parent’s door and sends photos, videos, or official receipts directly to you on WhatsApp.',
      },
    ],
  },
  whyChoose: {
    heading: 'Why NRI families trust NRI Mitra',
    subheading:
      'Built around the practical concerns of children living abroad while parents live independently in Telangana.',
    pillars: [
      {
        title: 'Privacy first',
        detail:
          'Land records, IDs, and medical prescriptions stay strictly between you, your family, and your assigned coordinator. We never post client visits or share family details.',
      },
      {
        title: 'Arrival code at the door',
        detail:
          'Before your helper knocks, you and your parent receive a one-time arrival code. Your parent only opens the door once the helper confirms that code.',
      },
      {
        title: 'Trained local helpers',
        detail:
          'Living in Khammam, Kothagudem, and Palwancha means knowing local streets, MeeSeva offices, and hospitals—and assisting elders gently at every step.',
      },
      {
        title: 'Fixed, transparent prices',
        detail:
          'Every service shows its base price, included hours, and hourly extension rate upfront. Extra hours are never added without checking with you first.',
      },
    ],
  },
  whereWeWork: {
    heading: 'Where we work',
    subheading:
      'Dedicated local coverage across three neighbouring towns in Telangana and nearby mandals.',
    towns: [
      {
        name: 'Khammam',
        areas: 'Khammam Urban, Wyra Road, Mamillagudem, Rotary Nagar, Tekulapalli, and nearby plots.',
        focus: 'Hospitals, District Collectorate, MeeSeva centres, municipal offices, and residential layouts.',
      },
      {
        name: 'Kothagudem',
        areas: 'Kothagudem Town, Chunchupally, Rudrampur, Bhadrachalam Road, and nearby colonies.',
        focus: 'Bank and pension errands, clinic accompaniment, revenue paperwork, and property checks.',
      },
      {
        name: 'Palwancha',
        areas: 'Palwancha Town, Kinnerasani Road, Navabharat Nagar, and surrounding residential areas.',
        focus: 'Parent doorstep support, utility coordination, local documentation, and regular plot visits.',
      },
    ],
  },
  faqs: [
    {
      q: 'How do my parents know the helper at the door is from NRI Mitra?',
      a: 'Before every visit, we send a unique arrival code to both your WhatsApp and your parent’s phone. Our helper states this code at the doorstep before entering or starting the task.',
    },
    {
      q: 'How are your helpers trained and verified?',
      a: 'Every helper in Khammam, Kothagudem, and Palwancha is background-verified and trained to assist elderly parents calmly across hospitals, banks, and local offices.',
    },
    {
      q: 'What happens if an office visit or hospital appointment takes longer than booked?',
      a: 'If the visit approaches the end of your booked hours, our coordinator contacts you on WhatsApp first. Extra time is added at the fixed hourly rate only after you confirm.',
    },
    {
      q: 'Are government challans, hospital bills, or courier fees included in the price?',
      a: 'No. Our fixed INR fee covers the helper’s time and local coordination. Official government fees, hospital bills, lab tests, and courier postage are paid at actuals with receipts.',
    },
    {
      q: 'How do I pay from abroad?',
      a: 'After completing the booking form, you receive a booking reference and our UPI details (9347524217-2@ybl). You can pay via any Indian UPI app (PhonePe, GPay, Paytm, NRE/NRO UPI) or ask a family member in India to pay and enter the UTR.',
    },
    {
      q: 'Can I book an urgent visit for today or tomorrow?',
      a: 'Yes. Choose the Urgent option in Step 4 of the booking form. Urgent requests add a 20% priority coordination fee so we can assign an available helper quickly.',
    },
    {
      q: 'Is NRI Mitra a medical service or home nursing agency?',
      a: 'No. NRI Mitra is not a medical provider and does not give medical advice. For medical assistance bookings, our helpers provide safe accompaniment, queue support, report pickup, and medicine delivery.',
    },
    {
      q: 'Can I speak with someone before booking?',
      a: 'Yes. Message or call us on +91 93467 88188 via WhatsApp anytime during support hours (8:00 AM to 8:00 PM IST), and we will help you pick the right service and hours.',
    },
  ],
  finalCta: {
    heading: 'Need dependable local support this week?',
    body: 'Book in under three minutes with upfront INR pricing, or reach us directly on WhatsApp to discuss your family’s needs.',
    primaryCta: 'Book a service',
    secondaryCta: 'Message on WhatsApp',
  },
};

export const ABOUT_CONTENT = {
  seo: {
    title: 'About Us — NRI Mitra',
    description:
      'Learn why NRI Mitra exists and how our trained local helpers support families and property in Khammam, Kothagudem, and Palwancha.',
  },
  heading: 'Built for peace of mind across time zones',
  intro:
    'Living in another country often means trying to coordinate a clinic visit, a municipal tax receipt, or a land check through late-night phone calls. NRI Mitra gives Non-Resident Indians one dependable, accountable local contact in Khammam, Kothagudem, and Palwancha.',
  sections: [
    {
      title: 'Why we focus on Khammam, Kothagudem, and Palwancha',
      body: 'Instead of stretching thin across dozens of cities, we stay close to the neighbourhoods, revenue offices, and hospitals of Khammam, Kothagudem, and Palwancha. Local familiarity lets our helpers move efficiently and treat your parents with unhurried warmth.',
    },
    {
      title: 'How we keep every visit accountable',
      body: 'Every task follows a clear structure: upfront scope, fixed hourly rates, an arrival verification code at your parent’s door, and WhatsApp photo or receipt updates when the job is done.',
    },
    {
      title: 'Respecting your family’s privacy',
      body: 'We do not publish client stories, showcase family photos, or invent endorsements. Your family’s address, documents, and health matters stay confidential.',
    },
  ],
};

export const CONTACT_CONTENT = {
  seo: {
    title: 'Contact Us — NRI Mitra',
    description:
      'Reach NRI Mitra by WhatsApp, phone (+91 93467 88188), or inquiry form for assistance in Khammam, Kothagudem, and Palwancha.',
  },
  heading: 'Talk to our local coordination desk',
  intro:
    'Whether you have a question before booking or want to check helper availability in a specific colony or mandal, reach out on WhatsApp or send us a note below.',
};

export const POLICY_PAGES = {
  privacy: {
    seo: {
      title: 'Privacy Policy — NRI Mitra',
      description: 'How NRI Mitra collects, uses, and protects family contact details, property records, and booking information.',
    },
    heading: 'Privacy policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        title: '1. Information you share when booking',
        body: 'When you book a service, we collect your name, phone/WhatsApp number, email, country of residence, your family member’s name, phone, and address in Telangana, and task-specific notes (such as property survey numbers, document lists, or hospital names).',
      },
      {
        title: '2. How we use this information',
        body: 'We use your details solely to coordinate the booked visit, share the arrival verification code with your family, send you photo/video updates and receipts, and verify your UPI payment reference.',
      },
      {
        title: '3. Document and photo confidentiality',
        body: 'Photographs of property, hospital prescriptions, official receipts, and identity documents shared during an errand are sent directly to your designated WhatsApp or email and are never used for marketing or shared with unrelated third parties.',
      },
      {
        title: '4. Data retention and deletion requests',
        body: 'You may write to us on WhatsApp (+91 93467 88188) or email sahithikrishna040307@gmail.com to request correction or deletion of your contact and booking details after your service is completed.',
      },
    ],
  },
  terms: {
    seo: {
      title: 'Terms of Service — NRI Mitra',
      description: 'Clear terms governing bookings, hourly rates, third-party actuals, and scope of assistance at NRI Mitra.',
    },
    heading: 'Terms of service',
    updated: 'Last updated: December 2026',
    sections: [
      {
        title: '1. Scope of assistance',
        body: 'NRI Mitra provides in-person local errands, family accompaniment, property observation, and administrative paperwork assistance in Khammam, Kothagudem, and Palwancha. We are not a law firm, real estate broker, licensed medical provider, or government agency.',
      },
      {
        title: '2. Medical assistance boundary',
        body: 'NRI Mitra is not a medical provider and does not give medical advice, diagnoses, or clinical nursing care. Our helpers assist strictly with accompaniment, queue handling, report collection, and pharmacy pickups.',
      },
      {
        title: '3. Pricing, extra hours, and actuals',
        body: 'Service fees are calculated upfront based on the selected service, hours (1 to 8), and urgency. Government fees, municipal dues, hospital bills, lab charges, and courier charges are extra at actuals. If a task requires time beyond the booked hours, we inform you before any extra hourly charge is applied.',
      },
      {
        title: '4. Family cooperation and safety',
        body: 'For home visits or accompaniment, our helper will verify the shared arrival code with your family member. We reserve the right to decline tasks that are unsafe, unlawful, or outside our service areas.',
      },
    ],
  },
  refund: {
    seo: {
      title: 'Refund and Cancellation Policy — NRI Mitra',
      description: 'Cancellation timelines, rescheduling rules, and UPI refund processing for NRI Mitra bookings.',
    },
    heading: 'Refund and cancellation policy',
    updated: 'Last updated: December 2026',
    sections: [
      {
        title: '1. Free rescheduling or cancellation before dispatch',
        body: 'If you reschedule or cancel at least 12 hours before your selected time slot starts, you receive a 100% refund of the service fee or can move your booking to another date at no cost.',
      },
      {
        title: '2. Cancellations within 12 hours of the slot',
        body: 'If you cancel less than 12 hours before the scheduled slot after a helper has already been allocated, a 25% coordination deduction applies and the remaining 75% is refunded.',
      },
      {
        title: '3. After the helper arrives at the location',
        body: 'Once a helper has reached the site, office, or residence and verified arrival, the base service fee is non-refundable. Any unused advance paid toward third-party actuals (such as government fees or courier charges) is refunded in full.',
      },
      {
        title: '4. How refunds are issued',
        body: 'Approved refunds are sent back to the originating UPI ID or Indian bank account within 5 to 7 working days. To cancel or reschedule, message us on WhatsApp at +91 93467 88188 with your booking reference.',
      },
    ],
  },
};

export const SLOT_LABELS: Record<TimeSlot, string> = {
  morning: 'Morning (9:00 AM to 12:00 PM)',
  afternoon: 'Afternoon (12:00 PM to 4:00 PM)',
  evening: 'Evening (4:00 PM to 7:00 PM)',
};

export type ServiceKey = 'land' | 'gov' | 'med' | 'visa' | 'spec';

export type AreaName = 'Khammam' | 'Kothagudem' | 'Palwancha';

export type TimeSlot = 'morning' | 'afternoon' | 'evening';

export type PriceRule = {
  base: number;
  inc: number;
  extra: number;
};

export type PriceTable = Record<ServiceKey, PriceRule>;

export type LandDetails = {
  propertyType: string;
  surveyOrPlotNumber: string;
  approximateSize: string;
  checks: string[];
  frequency: string;
};

export type GovDetails = {
  documentNeeded: string;
  forWhom: string;
  documentsAvailable: string;
};

export type MedDetails = {
  helpType: string;
  patientAge: string;
  mobility: string;
  facilityName: string;
};

export type VisaDetails = {
  documentNeeded: string;
  stage: string;
  courierNeeded: 'Yes' | 'No' | '';
};

export type SpecDetails = {
  taskDescription: string;
};

export type BookingFormState = {
  service: ServiceKey | '';
  land: LandDetails;
  gov: GovDetails;
  med: MedDetails;
  visa: VisaDetails;
  spec: SpecDetails;
  anythingElse: string;
  name: string;
  phone: string;
  email: string;
  country: string;
  familyName: string;
  familyPhone: string;
  area: AreaName | '';
  city: AreaName | '';
  localityArea: string;
  pincode: string;
  address: string;
  date: string;
  slot: TimeSlot | '';
  hours: number;
  urgency: 'standard' | 'urgent';
  consent: boolean;
};

export type BookingPayload = {
  service: ServiceKey;
  name: string;
  phone: string;
  email: string;
  country: string;
  area: AreaName;
  date: string;
  slot: TimeSlot;
  urgency: boolean;
  hours: number;
  details: Record<string, unknown> & {
    familyName: string;
    familyPhone: string;
    city: AreaName;
    localityArea: string;
    pincode: string;
    address: string;
    anythingElse?: string;
  };
};

export type BookingStatus =
  | 'awaiting_payment'
  | 'payment_verification_pending'
  | 'payment_verified'
  | 'helper_assigned'
  | 'completed'
  | 'cancelled';

export type BookingStatusHistoryEntry = {
  status: BookingStatus;
  changedAt: string;
  note?: string;
  helperName?: string;
  helperPhone?: string;
};

export type EmailDeliveryStatus = {
  sent: boolean;
  provider: 'resend' | 'unconfigured';
  error?: string;
};

export type NotificationSummary = {
  admin: EmailDeliveryStatus;
  customer?: EmailDeliveryStatus;
};

export type BookingNotificationState = {
  adminBooking?: EmailDeliveryStatus;
  customerBooking?: EmailDeliveryStatus;
  upiByUtr?: Record<
    string,
    {
      admin?: EmailDeliveryStatus;
      customer?: EmailDeliveryStatus;
    }
  >;
  paymentVerified?: {
    admin?: EmailDeliveryStatus;
    customer?: EmailDeliveryStatus;
  };
  helperAssigned?: {
    admin?: EmailDeliveryStatus;
    customer?: EmailDeliveryStatus;
  };
};

export type AdminBookingRecord = {
  ref: string;
  amount: number;
  service: ServiceKey;
  name: string;
  phone: string;
  email: string;
  country: string;
  area: string;
  date: string;
  slot: string;
  urgency: boolean;
  hours: number;
  details: Record<string, unknown>;
  utr?: string;
  paidAt?: string;
  status: BookingStatus;
  helperName?: string;
  helperPhone?: string;
  internalNotes?: string;
  statusHistory?: BookingStatusHistoryEntry[];
  createdAt: string;
  notificationState?: BookingNotificationState;
};

export type BookingResponse = {
  ref: string;
  amount: number;
  mailNotified?: boolean;
  notifications?: NotificationSummary;
};

export type PaymentSubmitResponse = {
  ok: true;
  status?: BookingStatus;
  assignedStatusLabel?: string;
  mailNotified?: boolean;
  notifications?: NotificationSummary;
};

export type ImageSlotSpec = {
  id: string;
  label: string;
  src: string;
  alt: string;
  aspectRatio: '16/9' | '4/3' | '3/2' | '1/1';
  recommendedSize: string;
  placement: string;
};

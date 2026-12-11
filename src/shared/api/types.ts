export type InvoiceStatus =
  | "Draft"
  | "Issued"
  | "Paid"
  | "Cancelled"
  | "Overdue";

export type InvoiceDocumentType =
  | "Invoice"
  | "Proforma"
  | "CreditNote"
  | "Quote"
  | "DeliveryNote"
  | "SalesOrder"
  | "AdvanceTaxDocument";

export type DocumentFlow = "Issued" | "Received";

export type AuditAction =
  | "Created"
  | "Updated"
  | "Issued"
  | "Paid"
  | "Cancelled"
  | "ReminderSent"
  | "Deleted"
  | "Duplicated"
  | "OverdueMarked"
  | "CreditNoteCreated"
  | "ProformaFinalized"
  | "CustomerCreated"
  | "CustomerUpdated"
  | "CustomerDeleted"
  | "CompanyUpdated"
  | "PaymentImportApplied"
  | "ExportRequested"
  | "GdprExport"
  | "GdprErasure"
  | "RecurringCreated"
  | "RecurringUpdated"
  | "RecurringDeleted"
  | "RecurringGenerated"
  | "LoginSucceeded"
  | "EmailSent";

export type AuditEntityType =
  | "Invoice"
  | "Customer"
  | "Company"
  | "Recurring"
  | "PaymentImport"
  | "Export"
  | "Gdpr"
  | "Auth";

export type AuditLogEntry = {
  id: string;
  occurredAt: string;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  entityNumber: string | null;
  actorUserId: string | null;
  actorClerkUserId: string | null;
  actorDisplayName: string | null;
  actorEmail: string | null;
  summary: string;
  detailsJson: string | null;
  companyId?: string | null;
};

export type PagedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export type Customer = {
  id: string;
  name: string;
  ico: string | null;
  dic: string | null;
  icDph: string | null;
  email: string | null;
  phone: string | null;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  country: string;
  peppolParticipantId: string | null;
  isPublicSector: boolean;
  createdAt: string;
  invoiceCount: number;
};

export type CustomerLookupItem = {
  id: string;
  name: string;
  ico: string | null;
  city: string | null;
};

export type CustomerSummary = {
  id: string;
  name: string;
  ico: string | null;
  invoiceCount: number;
  draftCount: number;
  issuedCount: number;
  paidCount: number;
  overdueCount: number;
  cancelledCount: number;
  totalInvoiced: number;
  paidAmount: number;
  outstandingAmount: number;
  overdueAmount: number;
  currency: string;
  lastInvoiceDate: string | null;
};

export type CreateCustomerInput = {
  name: string;
  ico?: string | null;
  dic?: string | null;
  icDph?: string | null;
  email?: string | null;
  phone?: string | null;
  street?: string | null;
  city?: string | null;
  postalCode?: string | null;
  country?: string | null;
};

export type CompanyCompletenessItem = {
  key: string;
  label: string;
  isRequired: boolean;
  isComplete: boolean;
  hint: string | null;
};

export type CompanyCompleteness = {
  isReadyToInvoice: boolean;
  completedRequired: number;
  totalRequired: number;
  percentComplete: number;
  items: CompanyCompletenessItem[];
};

export type CompanySettings = {
  id: string;
  name: string;
  legalForm: string | null;
  ico: string | null;
  dic: string | null;
  icDph: string | null;
  isVatPayer: boolean;
  commercialRegister: string | null;
  email: string | null;
  invoiceEmail: string | null;
  phone: string | null;
  website: string | null;
  contactPerson: string | null;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  country: string;
  bankIban: string | null;
  bankBic: string | null;
  bankName: string | null;
  hasFioBankToken: boolean;
  defaultDueDays: number;
  defaultVatRate: number;
  defaultCurrency: string;
  invoicePrefix: string | null;
  proformaPrefix: string | null;
  creditNotePrefix: string | null;
  defaultPaymentMethod: string | null;
  defaultConstantSymbol: string | null;
  defaultInvoiceNotes: string | null;
  invoiceFooter: string | null;
  invoicePdfTemplate: "classic" | "modern" | "compact";
  logoUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  completeness: CompanyCompleteness;
};

export type CompanySummary = {
  id: string;
  name: string;
  legalForm: string | null;
  ico: string | null;
  email: string | null;
  city: string | null;
  country: string;
  isVatPayer: boolean;
  logoUrl: string | null;
  isReadyToInvoice: boolean;
};

export type CompanyBank = {
  bankIban: string | null;
  bankBic: string | null;
  bankName: string | null;
  defaultPaymentMethod: string | null;
  defaultConstantSymbol: string | null;
  hasFioBankToken: boolean;
};

export type UpdateCompanyBankInput = {
  bankIban?: string | null;
  bankBic?: string | null;
  bankName?: string | null;
  defaultPaymentMethod?: string | null;
  defaultConstantSymbol?: string | null;
  fioBankToken?: string | null;
};

export type PublicInvoice = {
  number: string;
  documentType: InvoiceDocumentType;
  status: InvoiceStatus;
  seller: InvoiceParty;
  customer: InvoiceParty;
  sellerIsVatPayer: boolean;
  issueDate: string;
  dueDate: string;
  deliveryDate: string | null;
  paidAt: string | null;
  currency: string;
  variableSymbol: string | null;
  constantSymbol: string | null;
  specificSymbol: string | null;
  paymentMethod: string | null;
  bankIban: string | null;
  bankBic: string | null;
  notes: string | null;
  subtotal: number;
  vatTotal: number;
  total: number;
  isOverdue: boolean;
  items: InvoiceItem[];
};

export type PublicLink = {
  enabled: boolean;
  token: string | null;
  publicPath: string | null;
  expiresAt?: string | null;
  viewCount?: number;
  lastViewedAt?: string | null;
};

export type InvoiceAttachment = {
  id: string;
  invoiceId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  createdAt: string;
};

export type InvoiceParty = {
  name: string;
  ico: string | null;
  dic: string | null;
  icDph: string | null;
  email: string | null;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  country: string | null;
};

export type InvoiceItem = {
  id: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  subtotal: number;
  vatAmount: number;
  total: number;
  sortOrder: number;
};

export type InvoiceListItem = {
  id: string;
  number: string;
  documentType: InvoiceDocumentType;
  flow: DocumentFlow;
  status: InvoiceStatus;
  customerId: string;
  customerName: string;
  issueDate: string;
  dueDate: string;
  paidAt: string | null;
  currency: string;
  total: number;
  isOverdue: boolean;
  daysUntilDue: number | null;
  relatedInvoiceId: string | null;
  relatedInvoiceNumber: string | null;
  createdAt: string;
};

export type Invoice = {
  id: string;
  number: string;
  documentType: InvoiceDocumentType;
  flow: DocumentFlow;
  status: InvoiceStatus;
  customerId: string;
  customer: InvoiceParty;
  seller: InvoiceParty | null;
  sellerIsVatPayer?: boolean;
  issueDate: string;
  dueDate: string;
  deliveryDate: string | null;
  paidAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  lastReminderSentAt: string | null;
  reminderCount: number;
  currency: string;
  variableSymbol: string | null;
  constantSymbol: string | null;
  specificSymbol: string | null;
  paymentMethod: string | null;
  bankIban: string | null;
  bankBic: string | null;
  notes: string | null;
  relatedInvoiceId: string | null;
  relatedInvoiceNumber: string | null;
  subtotal: number;
  vatTotal: number;
  total: number;
  isOverdue: boolean;
  daysUntilDue: number | null;
  createdAt: string;
  updatedAt: string;
  isReverseCharge?: boolean;
  items: InvoiceItem[];
};

export type InvoiceItemInput = {
  description: string;
  unit?: string | null;
  quantity: number;
  unitPrice: number;
  vatRate?: number | null;
};

export type ExpenseOcrLineSuggestion = {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

export type ExpenseOcrResponse = {
  supplierName: string | null;
  supplierIco: string | null;
  supplierDic: string | null;
  supplierIcDph: string | null;
  invoiceNumber: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string;
  subtotal: number | null;
  vatTotal: number | null;
  total: number | null;
  lines: ExpenseOcrLineSuggestion[];
  engine: string;
  rawTextExcerpt: string | null;
};

export type ConvertDocumentInput = {
  documentType: InvoiceDocumentType;
  issueDate?: string | null;
  dueDate?: string | null;
  notes?: string | null;
};

export type CreateInvoiceInput = {
  customerId: string;
  issueDate?: string | null;
  dueDate?: string | null;
  deliveryDate?: string | null;
  currency?: string | null;
  variableSymbol?: string | null;
  constantSymbol?: string | null;
  specificSymbol?: string | null;
  paymentMethod?: string | null;
  bankIban?: string | null;
  bankBic?: string | null;
  notes?: string | null;
  status?: InvoiceStatus | null;
  documentType?: InvoiceDocumentType | null;
  flow?: DocumentFlow | null;
  items: InvoiceItemInput[];
};

export type BulkCreateInvoiceResult = {
  index: number;
  success: boolean;
  invoiceId: string | null;
  number: string | null;
  error: string | null;
  errorCode: string | null;
};

export type BulkCreateInvoicesResponse = {
  created: number;
  failed: number;
  results: BulkCreateInvoiceResult[];
};

export type BulkDeleteInvoiceResult = {
  id: string;
  success: boolean;
  number: string | null;
  error: string | null;
  errorCode: string | null;
};

export type BulkDeleteInvoicesResponse = {
  deleted: number;
  failed: number;
  results: BulkDeleteInvoiceResult[];
};

export type InvoiceStatusResponse = {
  id: string;
  number: string;
  documentType: InvoiceDocumentType;
  status: InvoiceStatus;
  paidAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
};

export type UpdateInvoiceInput = {
  customerId: string;
  issueDate: string;
  dueDate: string;
  deliveryDate?: string | null;
  currency?: string | null;
  variableSymbol?: string | null;
  constantSymbol?: string | null;
  specificSymbol?: string | null;
  paymentMethod?: string | null;
  bankIban?: string | null;
  bankBic?: string | null;
  notes?: string | null;
  items: InvoiceItemInput[];
  expectedUpdatedAt?: string | null;
};

export type InvoiceStats = {
  from: string | null;
  to: string | null;
  totalCount: number;
  draftCount: number;
  issuedCount: number;
  paidCount: number;
  overdueCount: number;
  cancelledCount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  overdueAmount: number;
  currency: string;
};

export type InvoiceReminder = {
  id: string;
  number: string;
  documentType?: InvoiceDocumentType;
  status: InvoiceStatus;
  customerId: string;
  customerName: string;
  customerEmail: string | null;
  issueDate: string;
  dueDate: string;
  currency: string;
  total: number;
  amountPaid: number;
  amountOutstanding: number;
  isOverdue: boolean;
  daysUntilDue: number;
  reminderCount: number;
  lastReminderSentAt: string | null;
};

export type SyncOverdueResponse = { updatedCount: number };

export type ReportOverview = {
  from: string | null;
  to: string | null;
  asOf: string;
  totalInvoices: number;
  draftCount: number;
  issuedCount: number;
  paidCount: number;
  overdueCount: number;
  cancelledCount: number;
  issuedAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  overdueAmount: number;
  cancelledAmount: number;
  averageInvoiceAmount: number;
  averageDaysToPay: number | null;
  collectionRatePercent: number;
  currency: string;
  byStatus: { status: InvoiceStatus; count: number; amount: number }[];
};

export type MonthlyRevenue = {
  year: number;
  currency: string;
  months: {
    year: number;
    month: number;
    label: string;
    issuedCount: number;
    issuedAmount: number;
    paidCount: number;
    paidAmount: number;
    outstandingAmount: number;
  }[];
  yearIssuedTotal: number;
  yearPaidTotal: number;
};

export type AgingReport = {
  asOf: string;
  currency: string;
  totalOutstanding: number;
  buckets: {
    key: string;
    label: string;
    fromDaysInclusive: number;
    toDaysInclusive: number | null;
    count: number;
    amount: number;
  }[];
  largestOutstanding: {
    id: string;
    number: string;
    customerName: string;
    dueDate: string;
    daysOverdue: number;
    total: number;
    currency: string;
    status: InvoiceStatus;
  }[];
};

export type TopCustomersReport = {
  from: string | null;
  to: string | null;
  currency: string;
  customers: {
    customerId: string;
    customerName: string;
    customerIco: string | null;
    invoiceCount: number;
    paidCount: number;
    outstandingCount: number;
    totalAmount: number;
    paidAmount: number;
    outstandingAmount: number;
    averageDaysToPay: number | null;
    shareOfRevenuePercent: number;
  }[];
};

export type VatReport = {
  from: string | null;
  to: string | null;
  currency: string;
  taxBaseTotal: number;
  vatTotal: number;
  grossTotal: number;
  byRate: {
    vatRate: number;
    itemCount: number;
    invoiceCount: number;
    taxBase: number;
    vatAmount: number;
    grossAmount: number;
  }[];
};

export type SearchHitType =
  | "customer"
  | "invoice"
  | "note"
  | "service"
  | "payment";

export type SearchHit = {
  type: SearchHitType | string;
  id: string;
  title: string;
  subtitle: string | null;
  number: string | null;
  email: string | null;
  ico: string | null;
  status: InvoiceStatus | null;
  amount: number | null;
  currency: string | null;
  issueDate: string | null;
  score: number;
};

export type GlobalSearch = {
  query: string;
  types: number;
  limit: number;
  totalHits: number;
  hits: SearchHit[];
};

export type ApiProblem = {
  title?: string;
  detail?: string;
  status?: number;
  code?: string;
  errors?: Record<string, string[]>;
  type?: string;
  instance?: string;
  /** Seconds until the rate-limit window resets (429). */
  retryAfterSeconds?: number;
};

/** Normalized company from ARES (CZ) or ORSF / RPO + FS (SK). */
export type RegistryCompany = {
  country: string;
  source: string;
  ico: string;
  name: string;
  legalForm: string | null;
  dic: string | null;
  icDph: string | null;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  countryCode: string;
  isVatPayer: boolean | null;
  commercialRegister: string | null;
};

export type RegistrySearchHit = {
  ico: string;
  name: string;
  city: string | null;
  icDph: string | null;
  isVatPayer: boolean | null;
  legalForm: string | null;
  source: string;
};

export type RegistrySearchResponse = {
  query: string;
  hits: RegistrySearchHit[];
};

export type VatVerification = {
  isValid: boolean;
  countryCode: string;
  vatNumber: string;
  name: string | null;
  address: string | null;
  source: string;
  userError: string | null;
};

export type FxRates = {
  base: string;
  date: string;
  rates: Record<string, number>;
  source: string;
  requestedDate?: string | null;
};

export type IbanLookup = {
  isValid: boolean;
  iban: string;
  countryCode: string | null;
  bankCode: string | null;
  bankName: string | null;
  bic: string | null;
  city: string | null;
  source: string;
};

export type FsVatPayer = {
  isVatPayer: boolean;
  ico: string;
  dic: string | null;
  icDph: string | null;
  name: string | null;
  source: string;
  warningCode?: string | null;
  warningMessage?: string | null;
};

export type SanctionsHit = {
  id: string | null;
  name: string;
  schema: string | null;
  countries: string[];
  topics: string[];
  detailUrl: string | null;
};

export type SanctionsSearch = {
  query: string;
  count: number;
  hits: SanctionsHit[];
  source: string;
};

export type SkObchodnyVestnik = {
  ico: string;
  found: boolean;
  name: string | null;
  portalUrl: string;
  source: string;
};

export type EmailTypoHint = {
  email: string;
  hasSuggestion: boolean;
  suggestedEmail: string | null;
  note: string | null;
  source: string;
};

export type PeppolParticipant = {
  participantId: string | null;
  name: string | null;
  country: string | null;
  scheme: string | null;
  documentTypes: string[];
};

export type PeppolLookup = {
  ico: string;
  found: boolean;
  participants: PeppolParticipant[];
  source: string;
};

export type PeppolSendResponse = {
  messageId: string;
  invoiceId: string;
  status: string;
  mode: string;
  detail: string;
};

export type MfEinvoiceSendResponse = {
  deliveryId: string;
  messageId: string;
  invoiceId: string;
  status: string;
  externalId: string | null;
  mode: string;
  detail: string;
  isTest: boolean;
};

export type EDeliveryItem = {
  id: string;
  invoiceId: string | null;
  channel: string;
  direction: string;
  status: string;
  format: string;
  messageId: string;
  externalId: string | null;
  participantId: string | null;
  isTest: boolean;
  mode: string | null;
  detail: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type EDeliveryList = {
  items: EDeliveryItem[];
};

export type CompanyEInvoiceSettings = {
  mfEinvoiceUserId: number | null;
  hasMfPrivateKey: boolean;
  mfEinvoiceUseDev: boolean;
  peppolParticipantId: string | null;
  peppolClientId: string | null;
  hasPeppolClientSecret: boolean;
  mfReady: boolean;
  peppolReady: boolean;
  peppolSendConfigured: boolean;
  peppolSendMode: string;
  featureEnabled: boolean;
  comingSoonMessage: string;
};

export type MfEinvoiceKeyPair = {
  privateKeyPem: string;
  publicKeyPem: string;
};

export type AddressNormalize = {
  displayName: string;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  countryCode: string | null;
  lat: number | null;
  lon: number | null;
  source: string;
};

export type OrsrDocument = {
  title: string | null;
  submittedAt: string | null;
  type: string | null;
};

export type OrsrCompanySummary = {
  ico: string;
  name: string;
  fileReference: string | null;
  courtName: string | null;
  street: string | null;
  cityPostal: string | null;
  documentsCount: number;
  documents: OrsrDocument[];
  source: string;
};

export type AdisregAccount = {
  account: string;
  bankCode: string | null;
  publishedAt: string | null;
  isStandard: boolean;
};

export type AdisregStatus = {
  dic: string;
  status: string;
  isUnreliable: boolean;
  found: boolean;
  taxOfficeCode: string | null;
  unreliablePublishedAt: string | null;
  accounts: AdisregAccount[];
  source: string;
};

export type IsirProceeding = {
  name: string | null;
  courtFile: string | null;
  state: string | null;
  city: string | null;
  detailUrl: string | null;
};

export type IsirStatus = {
  ico: string;
  hasProceedings: boolean;
  count: number;
  proceedings: IsirProceeding[];
  source: string;
};

export type RegisterUzUnit = {
  ico: string;
  dic: string | null;
  name: string;
  street: string | null;
  city: string | null;
  postalCode: string | null;
  foundedAt: string | null;
  cancelledAt: string | null;
  statementsCount: number;
  annualReportsCount: number;
  source: string;
};

export type PostalValidate = {
  isValid: boolean;
  code: string;
  country: string;
  exists: boolean;
  city: string | null;
  displayName: string | null;
  normalizedCode: string | null;
  source: string;
};

export type AresVrPerson = {
  name: string;
  role: string | null;
  organ: string | null;
  since: string | null;
};

export type AresVrSummary = {
  ico: string;
  name: string | null;
  courtFile: string | null;
  registeredCapital: string | null;
  officers: AresVrPerson[];
  officersCount: number;
  source: string;
};

export type RegisterUzStatement = {
  id: number;
  type: string | null;
  periodFrom: string | null;
  periodTo: string | null;
  assembledAt: string | null;
  filedAt: string | null;
  reportsCount: number;
};

export type RegisterUzStatements = {
  ico: string;
  name: string | null;
  statements: RegisterUzStatement[];
  source: string;
};

export type BusinessDay = {
  country: string;
  from: string;
  addDays: number;
  result: string;
  adjusted: boolean;
  holidaysSkipped: string[];
  source: string;
};

export type RpvsOwner = {
  name: string;
  isPublicOfficial: boolean;
  validFrom: string | null;
  validTo: string | null;
};

export type RpvsRegistration = {
  id: number;
  name: string | null;
  validFrom: string | null;
  validTo: string | null;
  isActive: boolean;
  partnerId: number | null;
  fileNumber: number | null;
};

export type RpvsStatus = {
  ico: string;
  isRegistered: boolean;
  name: string | null;
  partnerId: number | null;
  fileNumber: number | null;
  portalUrl: string | null;
  registrations: RpvsRegistration[];
  beneficialOwners: RpvsOwner[];
  source: string;
};

export type RegistrSmluvContract = {
  subjectName: string | null;
  description: string | null;
  publishedAt: string | null;
  value: string | null;
  partyName: string | null;
  detailUrl: string | null;
};

export type RegistrSmluvStatus = {
  ico: string;
  found: boolean;
  totalCount: number;
  portalUrl: string;
  recent: RegistrSmluvContract[];
  source: string;
};

export type LeiRecord = {
  lei: string;
  legalName: string | null;
  jurisdiction: string | null;
  registeredAs: string | null;
  entityStatus: string | null;
  registrationStatus: string | null;
  nextRenewalDate: string | null;
  city: string | null;
  country: string | null;
  detailUrl: string | null;
};

export type LeiLookup = {
  query: string;
  found: boolean;
  count: number;
  records: LeiRecord[];
  source: string;
};

export type BankCodeLookup = {
  code: string;
  country: string;
  name: string | null;
  bic: string | null;
  found: boolean;
  source: string;
};

export type BankCodeEntry = {
  code: string;
  name: string;
  bic: string | null;
};

export type BankCodeList = {
  country: string;
  items: BankCodeEntry[];
  source: string;
};

export type EuVatRateCountry = {
  country: string;
  standard: number;
  reduced: number[];
};

export type EuVatRates = {
  country: string | null;
  standard: number | null;
  reduced: number[];
  countries: EuVatRateCountry[];
  source: string;
};

export type Geolocate = {
  ip: string | null;
  countryCode: string | null;
  countryName: string | null;
  source: string;
};

export type MfEinvoiceItem = {
  id: string | null;
  format: string | null;
  customerName: string | null;
  supplierName: string | null;
  customerIco: string | null;
  supplierIco: string | null;
  issuedAt: string | null;
};

export type MfEinvoiceLookup = {
  ico: string;
  found: boolean;
  invoices: MfEinvoiceItem[];
  source: string;
};

export type CzJusticePdfLink = {
  title: string;
  url: string;
};

export type CzJusticePdf = {
  ico: string;
  found: boolean;
  links: CzJusticePdfLink[];
  source: string;
};

export type OpenDataDataset = {
  title: string | null;
  url: string | null;
  organization: string | null;
  notes: string | null;
};

export type OpenDataSearch = {
  query: string;
  country: string;
  found: boolean;
  datasets: OpenDataDataset[];
  source: string;
};

export type AvatarLookup = {
  emailHash: string;
  gravatarUrl: string;
  libravatarUrl: string;
  source: string;
};

export type PasswordCheck = {
  pwned: boolean;
  count: number;
  source: string;
};

export type OverdueJobSettings = {
  enabled: boolean;
  runAtHourUtc: number;
  runAtMinuteUtc: number;
  runOnStartup: boolean;
  startupDelaySeconds: number;
  disabledRecheckHours: number;
};

export type ReminderJobSettings = {
  enabled: boolean;
  runAtHourUtc: number;
  runAtMinuteUtc: number;
  runOnStartup: boolean;
  startupDelaySeconds: number;
  disabledRecheckHours: number;
  withinDays: number;
  onlyOverdue: boolean;
  minDaysBetweenReminders: number;
  markAsSent: boolean;
};

export type RecurringJobSettings = {
  enabled: boolean;
  intervalHours: number;
  startupDelaySeconds: number;
  disabledRecheckHours: number;
};

export type JobRunStatus = {
  lastRunAtUtc: string | null;
  lastMessage: string | null;
};

export type JobSettings = {
  overdueSync: OverdueJobSettings;
  reminderJob: ReminderJobSettings;
  recurringInvoices: RecurringJobSettings;
  overdueSyncRun: JobRunStatus;
  reminderJobRun: JobRunStatus;
  recurringInvoicesRun: JobRunStatus;
};

export type AdminHealth = {
  status: string;
  database: string;
  utc: string;
};

export type AdminCounts = {
  users: number;
  companies: number;
  customers: number;
  invoices: number;
  recurringTemplates: number;
  notes: number;
  catalogItems: number;
  auditLogs: number;
};

export type AdminInvoices = {
  draft: number;
  issued: number;
  paid: number;
  overdue: number;
  cancelled: number;
  openAmount: number;
  paidAmount: number;
  currency: string;
};

export type AdminUserSummary = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  isAdmin: boolean;
  companyName: string | null;
};

export type AdminOverview = {
  health: AdminHealth;
  counts: AdminCounts;
  invoices: AdminInvoices;
  recentUsers: AdminUserSummary[];
  jobs: JobSettings;
  generatedAtUtc: string;
};

export type ServiceCatalogItem = {
  id: string;
  description: string;
  unit: string;
  unitPrice: number;
  vatRate: number;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type AppUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastSeenAt: string | null;
  isAdmin?: boolean;
};

export type NoteBodyFormat = "html" | "markdown";

export type Note = {
  id: string;
  title: string;
  body: string;
  /** TipTap HTML or Markdown source. Older records may omit → treat as html. */
  bodyFormat?: NoteBodyFormat;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AuthResponse = {
  accessToken: string;
  expiresAt: string;
  user: AppUser;
  activeCompanyId?: string | null;
};

export type CompanyMembership = {
  companyId: string;
  name: string;
  role: string;
  isOwner: boolean;
};

export type CompanyInvite = {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  expiresAt: string;
  acceptedAt: string | null;
  acceptPath: string | null;
};

export type CompanyInvitePreview = {
  companyName: string;
  email: string;
  role: string;
  expiresAt: string;
  expired: boolean;
  alreadyAccepted: boolean;
  userExists: boolean;
};

export type RevokeAllPublicLinksResult = {
  revokedCount: number;
};

export type PaymentImportMatchStatus =
  | "matched"
  | "ambiguous"
  | "unmatched"
  | "already_paid"
  | "skipped"
  | "currency_mismatch"
  | "partial"
  | "amount_mismatch";

export type PaymentImportRowResult = {
  lineNumber: number;
  rawVariableSymbol: string | null;
  normalizedVariableSymbol: string | null;
  amount: number | null;
  bookingDate: string | null;
  counterparty: string | null;
  note: string | null;
  matchStatus: PaymentImportMatchStatus;
  invoiceId: string | null;
  invoiceNumber: string | null;
  invoiceTotal: number | null;
  invoiceCurrency: string | null;
  message: string | null;
  paymentCurrency?: string | null;
};

export type PaymentImportPreviewResponse = {
  totalRows: number;
  matched: number;
  ambiguous: number;
  unmatched: number;
  alreadyPaid: number;
  skipped: number;
  currencyMismatch: number;
  partial: number;
  rows: PaymentImportRowResult[];
};

export type PaymentImportConfirmResult = {
  invoiceId: string;
  success: boolean;
  message: string | null;
};

export type PaymentImportConfirmResponse = {
  markedPaid: number;
  failed: number;
  results: PaymentImportConfirmResult[];
};

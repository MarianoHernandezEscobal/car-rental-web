export type Role = "ADMIN" | "EMPLOYEE";
export type User = { id: number; name: string; email: string; role: Role; active?: boolean; createdAt?: string };

export type DocumentType = "CI" | "PASSPORT" | "DNI" | "OTHER";
export type Customer = {
  id: number;
  firstName: string;
  lastName: string;
  nickname: string | null;
  documentType: DocumentType;
  documentNumber: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  company: string | null;
  nationality: string | null;
  birthDate: string | null;
  licenseNumber: string | null;
  licenseIssued: string | null;
  licenseExpiry: string | null;
  notes: string | null;
  createdAt: string;
};

export type CustomerDocumentKind = "ID_FRONT" | "ID_BACK" | "LICENSE_FRONT" | "LICENSE_BACK" | "OTHER";
export type CustomerDocument = {
  id: number;
  customerId: number;
  kind: CustomerDocumentKind;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploadedBy: { name: string } | null;
};

export type VehicleCategory = "ECONOMY" | "COMPACT" | "SEDAN" | "SUV" | "PICKUP" | "VAN";
export type Transmission = "MANUAL" | "AUTOMATIC";
export type FuelType = "GASOLINE" | "DIESEL" | "HYBRID" | "ELECTRIC";
export type VehicleStatus = "AVAILABLE" | "MAINTENANCE" | "INACTIVE";
export type Vehicle = {
  id: number;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string | null;
  category: VehicleCategory;
  transmission: Transmission;
  fuel: FuelType;
  seats: number;
  mileage: number;
  dailyRate: number;
  status: VehicleStatus;
  notes: string | null;
  /** Nombre del archivo de la foto; cambia con cada foto nueva. */
  photo: string | null;
  rentedNow?: boolean;
};

export type RentalStatus = "RESERVED" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type ChargeType = "TOLL" | "OTHER";
export type ExtraCharge = { id: string; type: ChargeType; description: string | null; amount: number };

export type PaymentType = "PAYMENT" | "REFUND";
export type PaymentMethod = "CASH" | "CARD" | "TRANSFER" | "OTHER";
export type Payment = {
  id: number;
  type: PaymentType;
  method: PaymentMethod;
  amount: number;
  paidAt: string;
  reference: string | null;
  notes: string | null;
  createdBy: { name: string } | null;
};

export type Rental = {
  id: number;
  customerId: number;
  vehicleId: number;
  customer: Pick<Customer, "id" | "firstName" | "lastName"> & Partial<Customer>;
  vehicle: Pick<Vehicle, "id" | "brand" | "model" | "plate"> & Partial<Vehicle>;
  startAt: string;
  endAt: string;
  pickupLocation: string | null;
  returnLocation: string | null;
  status: RentalStatus;
  currency: string;
  days: number;
  /** Se acordó el total, no un precio por día. */
  fixedPrice: boolean;
  dailyRate: number;
  baseAmount: number;
  extras: ExtraCharge[];
  extrasAmount: number;
  total: number;
  mileageOut: number | null;
  mileageIn: number | null;
  fuelOut: string | null;
  fuelIn: string | null;
  deliveredAt: string | null;
  returnedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  notes: string | null;
  invoiced: boolean;
  createdAt: string;
};

/** Lo que entregó el cliente y lo que falta cobrar. */
export type RentalWithBalance = Rental & { paid: number; balance: number };

export type RentalDetail = RentalWithBalance & {
  payments: Payment[];
  createdBy: { name: string } | null;
  /** Otro cliente autorizado a manejar el auto. */
  additionalDriver: Customer | null;
};

export type RentalMediaStage = "DELIVERY" | "RETURN";
export type RentalMediaItem = {
  id: number;
  stage: RentalMediaStage;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  uploadedBy: { name: string } | null;
  url: string;
  downloadUrl: string;
};
export type RentalMediaList = { keep: boolean; retentionDays: number; expiresAt: string | null; items: RentalMediaItem[] };

export type Quote = {
  days: number;
  /** Se acordó el total, no un precio por día. */
  fixedPrice: boolean;
  dailyRate: number;
  baseAmount: number;
  extrasAmount: number;
  total: number;
  currency: string;
};

export type CustomerDetail = Customer & { rentals: Rental[]; documents: CustomerDocument[] };

export type Paginated<T> = { items: T[]; total: number; page: number; limit: number };

export type ExpenseType = "REPAIR" | "MAINTENANCE" | "OTHER";
export type VehicleExpense = {
  id: number;
  vehicleId: number;
  type: ExpenseType;
  date: string;
  amount: number;
  description: string | null;
  createdBy?: { name: string } | null;
};

/** profit = alquiler + otros cargos - gastos. Los peajes no cuentan como ganancia. */
export type ReportSummary = {
  rentals: number;
  days: number;
  rentalAmount: number;
  otherCharges: number;
  expenses: number;
  profit: number;
  tolls: number;
  paid: number;
  owed: number;
};
export type VehicleReport = {
  vehicle: Pick<Vehicle, "id" | "brand" | "model" | "year" | "plate" | "status">;
  summary: ReportSummary;
  rentals: {
    id: number;
    date: string;
    customer: string;
    status: RentalStatus;
    invoiced: boolean;
    days: number;
    dailyRate: number;
    rentalAmount: number;
    otherCharges: number;
    tolls: number;
    total: number;
    paid: number;
    owed: number;
  }[];
  expenses: Pick<VehicleExpense, "id" | "date" | "type" | "description" | "amount">[];
};
type ReportHead = { from: string | null; to: string | null; currency: string };
export type VehiclesReport = ReportHead & { totals: ReportSummary; vehicles: VehicleReport[] };
export type SingleVehicleReport = ReportHead & VehicleReport;

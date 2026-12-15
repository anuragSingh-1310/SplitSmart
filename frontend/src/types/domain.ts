export type GroupCategory =
  | 'Trip'
  | 'Work'
  | 'Food & Outing'
  | 'Home & Roommates'
  | 'Other';

export type SplitType = 'EQUAL' | 'CUSTOM' | 'PERCENTAGE' | 'ITEMIZED';

export type ExpenseCategory =
  | 'Accommodation'
  | 'Flights & Transit'
  | 'Food & Dining'
  | 'Groceries'
  | 'Utilities & Rent'
  | 'Office & Client'
  | 'Entertainment'
  | 'Personal';

export interface Member {
  id: string;
  name: string;
  initials: string;
  email: string;
  role?: string;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
  percentage?: number;
}

export interface ExpenseItem {
  id: string;
  name: string;
  price: number;
  assignedMemberIds: string[];
}

export interface Expense {
  id: string;
  groupId: string | null; // null = Personal tracking expense
  description: string;
  amount: number;
  paidById: string;
  category: ExpenseCategory;
  splitType: SplitType;
  date: string; // YYYY-MM-DD
  splits: ExpenseSplit[];
  items?: ExpenseItem[];
  notes?: string;
}

export interface ExpenseGroup {
  id: string;
  name: string;
  description: string;
  category: GroupCategory;
  memberIds: string[];
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  groupId: string | null;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  status: 'PENDING' | 'PAID';
  paidAt?: string;
  note?: string;
}

export interface SuggestedTransfer {
  id: string;
  groupId: string | null;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}

export interface ActivityEvent {
  id: string;
  groupId: string | null;
  type: 'EXPENSE_ADDED' | 'SETTLEMENT_PAID' | 'GROUP_CREATED';
  title: string;
  detail: string;
  amount?: number;
  timestamp: string;
}

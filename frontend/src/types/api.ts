export type BackendGroupCategory = 'TRIP' | 'WORK' | 'FOOD' | 'HOME' | 'OTHER';
export type BackendGroupRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type BackendSplitType = 'EQUAL' | 'CUSTOM_AMOUNT' | 'PERCENTAGE' | 'ITEMIZED';
export type BackendExpenseCategory =
  | 'ACCOMMODATION'
  | 'FLIGHTS_TRANSIT'
  | 'FOOD_DINING'
  | 'GROCERIES'
  | 'UTILITIES_RENT'
  | 'OFFICE_CLIENT'
  | 'ENTERTAINMENT'
  | 'OTHER';
export type BackendSettlementStatus = 'PENDING' | 'COMPLETED';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string | null;
  timestamp: string;
}

export interface UserDto {
  id: string;
  fullName: string;
  email: string;
  defaultCurrency: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponseDto {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserDto;
}

export interface RegisterRequestDto {
  fullName: string;
  email: string;
  password: string;
  defaultCurrency?: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface GroupDto {
  id: string;
  name: string;
  description: string | null;
  category: BackendGroupCategory;
  createdById: string;
  createdByName: string;
  createdAt: string;
}

export interface CreateGroupRequestDto {
  name: string;
  description?: string;
  category: BackendGroupCategory;
}

export interface GroupMemberDto {
  id: string;
  groupId: string;
  userId: string;
  fullName: string;
  email: string;
  role: BackendGroupRole;
  joinedAt: string;
}

export interface AddGroupMemberRequestDto {
  email?: string;
  userId?: string;
  role?: BackendGroupRole;
}

export interface ExpenseSplitRequestDto {
  userId: string;
  owedAmount: number;
}

export interface CreateExpenseRequestDto {
  description: string;
  amount: number;
  category: BackendExpenseCategory;
  paidById: string;
  groupId: string | null;
  splitType: BackendSplitType;
  expenseDate: string;
  splits: ExpenseSplitRequestDto[];
}

export interface ExpenseSplitDto {
  id: string;
  userId: string;
  userName: string;
  owedAmount: number;
}

export interface ExpenseDto {
  id: string;
  description: string;
  amount: number;
  category: BackendExpenseCategory;
  paidById: string;
  paidByName: string;
  groupId: string | null;
  groupName: string | null;
  splitType: BackendSplitType;
  expenseDate: string;
  createdAt: string;
  splits: ExpenseSplitDto[];
}

export interface CreateSettlementRequestDto {
  groupId: string;
  paidById: string;
  paidToId: string;
  amount: number;
  completeImmediately: boolean;
}

export interface SettlementDto {
  id: string;
  groupId: string;
  groupName: string;
  paidById: string;
  paidByName: string;
  paidToId: string;
  paidToName: string;
  amount: number;
  status: BackendSettlementStatus;
  settledAt: string | null;
  createdAt: string;
}

export interface SuggestedTransferDto {
  groupId: string;
  groupName: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
}

export interface GroupBalanceDto {
  userId: string;
  fullName: string;
  netBalance: number;
}

export interface DashboardDto {
  totalExpenses: number;
  amountYouOwe: number;
  amountOwedToYou: number;
  netPosition: number;
  totalExpensesCount: number;
  recentExpenses: ExpenseDto[];
  activeGroups: Array<{
    id: string;
    name: string;
    category: BackendGroupCategory;
    memberCount: number;
    totalSpent: number;
    yourNetBalance: number;
  }>;
  monthlySpending: Array<{
    month: string;
    shared: number;
    personal: number;
  }>;
  categorySpending: Array<{
    category: BackendExpenseCategory;
    amount: number;
  }>;
}

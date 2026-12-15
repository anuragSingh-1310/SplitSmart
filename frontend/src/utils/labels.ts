import type {
  BackendExpenseCategory,
  BackendGroupCategory,
  BackendSplitType,
} from '../types/api';

export const GROUP_CATEGORY_LABELS: Record<BackendGroupCategory, string> = {
  TRIP: 'Trip',
  WORK: 'Work',
  FOOD: 'Food & Outing',
  HOME: 'Home & Roommates',
  OTHER: 'Other',
};

export const EXPENSE_CATEGORY_LABELS: Record<BackendExpenseCategory, string> = {
  ACCOMMODATION: 'Accommodation',
  FLIGHTS_TRANSIT: 'Flights & Transit',
  FOOD_DINING: 'Food & Dining',
  GROCERIES: 'Groceries',
  UTILITIES_RENT: 'Utilities & Rent',
  OFFICE_CLIENT: 'Office & Client',
  ENTERTAINMENT: 'Entertainment',
  OTHER: 'Personal / Other',
};

export const SPLIT_TYPE_LABELS: Record<BackendSplitType, string> = {
  EQUAL: 'Equal',
  CUSTOM_AMOUNT: 'Custom',
  PERCENTAGE: 'Percentage',
  ITEMIZED: 'Item-wise',
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

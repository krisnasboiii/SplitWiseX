export type CurrencySymbol = '₹' | '$' | '€' | '£';
export type ContrastMode = 'standard' | 'high';
export type LayoutDensity = 'comfortable' | 'compact';

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  avatarUrl?: string | null;
  phone?: string | null;
  initials: string;
  currencySymbol?: CurrencySymbol;
  contrastMode?: ContrastMode;
  density?: LayoutDensity;
  notifExpenseAdded?: boolean;
  notifSettlementReceived?: boolean;
  notifGroupInvitations?: boolean;
  notifWeeklySummary?: boolean;
  createdAt: string;
}

export interface PersonalExpenseItem {
  id: string;
  groupId: string;
  groupName: string;
  title: string;
  amountPaise: number;
  category: ExpenseCategory;
  splitType: SplitType;
  paidByUserId: string;
  paidBy?: Pick<User, 'id' | 'fullName' | 'username' | 'initials'>;
  mySharePaise: number;
  personalDeltaPaise: number;
  createdAt: string;
}

export interface PersonalExpensesData {
  totalPaidPaise: number;
  totalSharePaise: number;
  expenses: PersonalExpenseItem[];
}

export type Role = 'ADMIN' | 'MEMBER';

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: Role;
  joinedAt: string;
  user: User;
}

export interface Group {
  id: string;
  name: string;
  description?: string | null;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  creator?: Pick<User, 'id' | 'fullName' | 'username' | 'initials'>;
  members?: GroupMember[];
  totalExpensesPaise?: number;
  myNetBalancePaise?: number;
  _count?: {
    members: number;
    expenses: number;
    settlements?: number;
  };
}

export interface DashboardSummary {
  overallNetBalancePaise: number;
  totalOwedToUserPaise: number;
  totalUserOwesPaise: number;
}

export type SplitType = 'EQUAL' | 'UNEQUAL' | 'PERCENTAGE';

export type ExpenseCategory =
  | 'DINING'
  | 'STAY'
  | 'TRANSPORT'
  | 'GROCERIES'
  | 'UTILITIES'
  | 'TICKETS'
  | 'GENERAL';

export interface ExpenseSplit {
  id: string;
  expenseId: string;
  userId: string;
  amountPaise: number;
  percentage?: number | null;
  user?: User;
}

export interface Expense {
  id: string;
  groupId: string;
  paidByUserId: string;
  title: string;
  amountPaise: number;
  splitType: SplitType;
  category: ExpenseCategory;
  notes?: string | null;
  createdAt: string;
  paidBy?: User;
  splits?: ExpenseSplit[];
}

export type SettlementMethod = 'UPI' | 'BANK_TRANSFER' | 'CASH' | 'CARD';

export interface Settlement {
  id: string;
  groupId: string;
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  method: SettlementMethod;
  note?: string | null;
  createdAt: string;
  fromUser?: User;
  toUser?: User;
}

export interface DebtTransfer {
  fromUserId: string;
  toUserId: string;
  amountPaise: number;
  fromUser?: User | null;
  toUser?: User | null;
}

export interface MemberBalance {
  userId: string;
  role?: Role;
  totalPaidPaise: number;
  totalSharePaise: number;
  netBalancePaise: number; // positive = owed to user, negative = user owes
  user?: User | null;
}

export interface GroupDetailsData {
  group: Group;
  summary: {
    totalGroupExpensesPaise: number;
    expenseCount: number;
    settlementCount: number;
    myBalance: MemberBalance;
  };
  memberBalances: MemberBalance[];
  simplifiedDebts: DebtTransfer[];
  expenses: Expense[];
  settlements: Settlement[];
}

export interface HealthCheckResponse {
  success: boolean;
  message: string;
  timestamp: string;
  uptimeSeconds: number;
  environment: string;
  database: string;
}

export type ActivityType =
  | 'EXPENSE_ADDED'
  | 'GROUP_CREATED'
  | 'MEMBER_ADDED'
  | 'SETTLEMENT_COMPLETED';

export interface ActivityItem {
  id: string;
  groupId: string;
  actorUserId: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  amountPaise?: number | null;
  createdAt: string;
  actor?: Pick<User, 'id' | 'fullName' | 'username' | 'initials' | 'avatarUrl'>;
  group?: {
    id: string;
    name: string;
  };
}

import type {
  BusinessActionPayload,
  BusinessDetail,
  BusinessListItem,
  BusinessesListData,
  BusinessesListParams,
} from '@/types/adminBusinesses';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

const DEMO_BUSINESSES: BusinessListItem[] = [
  {
    id: 'demo-business-1',
    businessId: 'BIZ-1001',
    businessName: 'Northwind Utilities',
    logoUrl: null,
    email: 'finance@northwind.example',
    phone: '08031110001',
    address: '12 Marina, Lagos',
    status: 'active',
    createdAt: daysAgo(90),
    userCount: 8,
    branchCount: 3,
    companyBalance: 2450000,
    totalBranchBalance: 680000,
    walletStatus: 'active',
  },
  {
    id: 'demo-business-2',
    businessId: 'BIZ-1002',
    businessName: 'Cedar Estate Managers',
    logoUrl: null,
    email: 'ops@cedarestate.example',
    phone: '08032220002',
    address: '4 Adeola Odeku, Victoria Island',
    status: 'active',
    createdAt: daysAgo(40),
    userCount: 5,
    branchCount: 2,
    companyBalance: 410000,
    totalBranchBalance: 125000,
    walletStatus: 'active',
  },
  {
    id: 'demo-business-3',
    businessId: 'BIZ-1003',
    businessName: 'Harbor Clinics Ltd',
    logoUrl: null,
    email: 'billing@harborclinics.example',
    phone: '08033330003',
    address: '19 Aba Road, Port Harcourt',
    status: 'suspended',
    createdAt: daysAgo(120),
    userCount: 4,
    branchCount: 2,
    companyBalance: 78000,
    totalBranchBalance: 22000,
    walletStatus: 'frozen',
  },
  {
    id: 'demo-business-4',
    businessId: 'BIZ-1004',
    businessName: 'Kano Retail Hub',
    logoUrl: null,
    email: 'hello@kanoretail.example',
    phone: '08034440004',
    address: '7 Zoo Road, Kano',
    status: 'inactive',
    createdAt: daysAgo(200),
    userCount: 2,
    branchCount: 1,
    companyBalance: 0,
    totalBranchBalance: 0,
    walletStatus: 'inactive',
  },
];

function buildBusinessDetail(item: BusinessListItem): BusinessDetail {
  return {
    id: item.id,
    businessId: item.businessId,
    businessName: item.businessName,
    logoUrl: item.logoUrl,
    email: item.email,
    phone: item.phone,
    address: item.address,
    status: item.status,
    emailVerified: item.status !== 'inactive',
    phoneVerified: true,
    createdAt: item.createdAt,
    updatedAt: hoursAgo(6),
    companyWallet: {
      id: `${item.id}-wallet-company`,
      availableBalance: item.companyBalance,
      balance: item.companyBalance,
      status: item.walletStatus ?? 'active',
      isFrozen: item.status === 'suspended',
    },
    wallets: [
      {
        id: `${item.id}-wallet-company`,
        scope: 'company',
        branchId: null,
        branchName: null,
        availableBalance: item.companyBalance,
        balance: item.companyBalance,
        currency: 'NGN',
        status: item.walletStatus ?? 'active',
        isFrozen: item.status === 'suspended',
        dailyLimit: 5000000,
        virtualAccount: {
          bankName: 'Wema Bank',
          accountName: item.businessName,
          accountNumber: '0123456789',
        },
      },
      ...(item.branchCount > 1
        ? [
            {
              id: `${item.id}-wallet-branch-1`,
              scope: 'branch',
              branchId: `${item.id}-branch-2`,
              branchName: 'Ikeja branch',
              availableBalance: Math.round(item.totalBranchBalance * 0.6),
              balance: Math.round(item.totalBranchBalance * 0.6),
              currency: 'NGN',
              status: item.walletStatus ?? 'active',
              isFrozen: item.status === 'suspended',
              dailyLimit: 750000,
              virtualAccount: {
                bankName: 'Wema Bank',
                accountName: `${item.businessName} Ikeja`,
                accountNumber: '0987654321',
              },
            },
          ]
        : []),
    ],
    users: [
      {
        id: `${item.id}-user-1`,
        firstName: 'Demo',
        lastName: 'Admin',
        email: item.email,
        phone: item.phone,
        role: 'owner',
        status: item.status === 'inactive' ? 'inactive' : 'active',
        branchId: null,
        createdAt: item.createdAt,
      },
      {
        id: `${item.id}-user-2`,
        firstName: 'Ngozi',
        lastName: 'Okeke',
        email: `finance.${item.id}@example.com`,
        phone: '08035550002',
        role: 'finance',
        status: item.status === 'inactive' ? 'inactive' : 'active',
        branchId: null,
        createdAt: item.createdAt,
      },
    ],
    branches: [
      {
        id: `${item.id}-branch-1`,
        name: 'Head office',
        code: 'HQ',
        city: item.address.split(',').at(-1)?.trim() || 'Lagos',
        status: item.status === 'inactive' ? 'inactive' : 'active',
        isHeadOffice: true,
        meterNumber: '45001234567',
        disco: 'IKEDC',
      },
      ...(item.branchCount > 1
        ? [
            {
              id: `${item.id}-branch-2`,
              name: 'Ikeja branch',
              code: 'IKJ',
              city: 'Lagos',
              status: item.status === 'inactive' ? 'inactive' : 'active',
              isHeadOffice: false,
              meterNumber: '45007654321',
              disco: 'IKEDC',
            },
          ]
        : []),
    ],
    stats: {
      transactionCount: item.status === 'inactive' ? 0 : 42,
      completedDebitVolume: item.companyBalance,
      userCount: item.userCount,
      branchCount: item.branchCount,
    },
  };
}

function findBusiness(businessId: string): BusinessListItem {
  const business = DEMO_BUSINESSES.find(
    (item) => item.id === businessId || item.businessId === businessId
  );
  if (!business) {
    throw new Error('Business not found');
  }
  return business;
}

function buildStats() {
  return {
    total: DEMO_BUSINESSES.length,
    active: DEMO_BUSINESSES.filter((item) => item.status === 'active').length,
    suspended: DEMO_BUSINESSES.filter((item) => item.status === 'suspended').length,
    inactive: DEMO_BUSINESSES.filter((item) => item.status === 'inactive').length,
  };
}

export function getMockBusinessesList(params: BusinessesListParams = {}): BusinessesListData {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = params.search?.trim().toLowerCase() ?? '';
  const status = params.status && params.status !== '__all__' ? params.status : null;

  let filtered = DEMO_BUSINESSES;
  if (status) {
    filtered = filtered.filter((item) => item.status === status);
  }
  if (search) {
    filtered = filtered.filter((item) =>
      [item.businessName, item.businessId, item.email, item.phone, item.id]
        .join(' ')
        .toLowerCase()
        .includes(search)
    );
  }

  const { items, pagination } = paginate(filtered, page, limit);
  return {
    stats: buildStats(),
    filters: {
      statuses: ['active', 'suspended', 'inactive'],
      appliedStatus: status,
    },
    businesses: clone(items),
    pagination,
  };
}

export function getMockBusinessDetail(businessId: string): BusinessDetail {
  return clone(buildBusinessDetail(findBusiness(businessId)));
}

export function mockBlockBusiness(payload: BusinessActionPayload): BusinessDetail {
  const business = findBusiness(payload.businessId);
  business.status = 'suspended';
  business.walletStatus = 'frozen';
  return getMockBusinessDetail(business.id);
}

export function mockUnblockBusiness(businessId: string): BusinessDetail {
  const business = findBusiness(businessId);
  business.status = 'active';
  business.walletStatus = 'active';
  return getMockBusinessDetail(business.id);
}

export function mockDeactivateBusiness(payload: BusinessActionPayload): BusinessDetail {
  const business = findBusiness(payload.businessId);
  business.status = 'inactive';
  business.walletStatus = 'inactive';
  return getMockBusinessDetail(business.id);
}

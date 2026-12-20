register(
  'business',
  {
    'سازمان|Organization': ['home', 'team', 'sponsors', 'members', 'documents'],
    'تجارت|Commerce': [
      'inventory',
      'orders',
      'returns',
      'reports',
      'settlement',
    ],
    'حساب|Account': accountPages,
  },
  { ...orgViews, home: sellerReport },
)

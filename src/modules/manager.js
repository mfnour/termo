register(
  'manager',
  {
    'مدیریت|Management': [
      'home',
      'review',
      'family',
      'tickets',
      'reports',
      'audit',
      'messages',
      'alerts',
      'settings',
      'profile',
      'ai',
    ],
  },
  {
    home: () =>
      panel(
        titles.access,
        row(
          ...routes()
            .slice(1)
            .map((p) => link(p)),
        ),
      ),
    review,
    reports: analytics,
    audit,
  },
)

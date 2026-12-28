window.RENTPRO_CONFIG = {
  API_BASE:
    window.location.port === '5000' || window.location.protocol === 'https:'
      ? `${window.location.origin}/api`
      : 'http://localhost:5000/api',
  FILE_BASE:
    window.location.port === '5000' || window.location.protocol === 'https:'
      ? window.location.origin
      : 'http://localhost:5000',
};

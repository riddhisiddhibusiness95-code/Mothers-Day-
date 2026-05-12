const FALLBACK_PUBLIC_URL = 'https://cute-sundae-d0037a.netlify.app';

export const getPublicBaseUrl = () => {
  const envUrl = import.meta.env.VITE_PUBLIC_SITE_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');

  const savedUrl = localStorage.getItem('mothersDayPublicUrl');
  if (savedUrl) return savedUrl.replace(/\/$/, '');

  const { protocol, hostname, origin } = window.location;
  const isLocal =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.endsWith('.local');

  if (protocol.startsWith('http') && !isLocal) return origin;

  return FALLBACK_PUBLIC_URL;
};

export const createShareUrl = (giftId) => `${getPublicBaseUrl()}/gift/${giftId}`;

export const createWhatsAppUrl = (giftUrl) => {
  const message =
`💖 Mom, I made a special Mother’s Day surprise for you!\n\nOpen here: ${giftUrl}`;

  const whatsappUrl =
`https://wa.me/?text=${encodeURIComponent(message)}`;

  return whatsappUrl;
};

// Keep submission URLs, query strings, referrers and form values out of request logs.
export function enquiryRequestLog(method: string, url: string) {
  const path = url.split('?')[0].toLowerCase().replace(/\/$/, '');
  if (!/^\/api\/(?:contact(?:\/(?:quote|send-quote-otp))?|inquiries)$/.test(path)) return undefined;
  return { method, url: path };
}

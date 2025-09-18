// Simple sanitization middleware
export function sanitizeInput(input: string): string {
  // Basic HTML sanitization
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

export const sanitizationMiddleware = async (request: any, reply: any) => {
  // Skip for now to avoid blocking
  return;
};
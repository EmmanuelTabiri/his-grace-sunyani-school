import { describe, expect, it } from 'vitest';
import { schoolWhatsAppUrl } from './whatsapp';

describe('school WhatsApp contact', () => {
  it('opens the supplied Ghanaian number with the country code', () => {
    expect(schoolWhatsAppUrl).toBe('https://wa.me/233244652220');
  });
});
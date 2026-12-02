import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './api.js';

describe('getErrorMessage', () => {
  it('suggests checking CORS when a request receives no response', () => {
    const message = getErrorMessage(new AxiosError('Network Error'));

    expect(message).toContain('CORS permits this client origin');
    expect(message).toContain('http://localhost:3000');
  });
});

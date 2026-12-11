import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { errorMessage } from './errors';

describe('errorMessage', () => {
  it('says a known code in Indonesian', () => {
    const error = new ApiError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
    expect(errorMessage(error)).toBe('Email atau kata sandi salah.');
  });

  it('keeps the server sentence for a code it does not know', () => {
    expect(errorMessage(new ApiError('SOMETHING_NEW', 'Brand new problem', 409))).toBe(
      'Brand new problem',
    );
  });

  it('shows the field issue when the server names one', () => {
    const error = new ApiError('VALIDATION_FAILED', 'Validation failed', 400, [
      { path: 'name', message: 'Too small' },
    ]);
    expect(errorMessage(error)).toBe('name: Too small');
  });

  it('uses the code message when the issue names no field', () => {
    const error = new ApiError('VALIDATION_FAILED', 'Validation failed', 400, [
      { path: '', message: 'Invalid UUID' },
    ]);
    expect(errorMessage(error)).toBe('Isian belum benar. Periksa lagi.');
  });

  it('keeps the network message and answers a plain error generically', () => {
    expect(errorMessage(new ApiError('NETWORK_ERROR', 'Tidak ada koneksi.', 0))).toBe(
      'Tidak ada koneksi.',
    );
    expect(errorMessage(new Error('boom'))).toBe('Terjadi kesalahan.');
  });
});

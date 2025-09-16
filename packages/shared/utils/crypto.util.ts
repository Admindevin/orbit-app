import CryptoJS from 'crypto-js';

const SECRET_KEY = process.env.REACT_APP_CRYPTO_SECRET || 'default-secret-key';
const IV_LENGTH = 16; // For AES, this is always 16

export class CryptoUtil {
  // Encryption with IV
  static encrypt(data: string): string {
    try {
      const iv = CryptoJS.lib.WordArray.random(IV_LENGTH);
      const encrypted = CryptoJS.AES.encrypt(data, CryptoJS.enc.Utf8.parse(SECRET_KEY), {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      });
      
      // Combine IV and encrypted data
      return iv.concat(encrypted.ciphertext).toString(CryptoJS.enc.Base64);
    } catch (error) {
      console.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  // Decryption with IV
  static decrypt(encryptedData: string): string {
    try {
      const encryptedDataBytes = CryptoJS.enc.Base64.parse(encryptedData);
      
      // Extract IV (first 16 bytes)
      const iv = CryptoJS.lib.WordArray.create(encryptedDataBytes.words.slice(0, IV_LENGTH / 4));
      
      // Extract ciphertext (rest of the bytes)
      const ciphertext = CryptoJS.lib.WordArray.create(encryptedDataBytes.words.slice(IV_LENGTH / 4));
      
      const decrypted = CryptoJS.AES.decrypt(
        { ciphertext: ciphertext } as any,
        CryptoJS.enc.Utf8.parse(SECRET_KEY),
        {
          iv: iv,
          mode: CryptoJS.mode.CBC,
          padding: CryptoJS.pad.Pkcs7
        }
      );
      
      return decrypted.toString(CryptoJS.enc.Utf8);
    } catch (error) {
      console.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  // Hash data (one-way) with salt
  static hash(data: string, salt: string = ''): string {
    return CryptoJS.SHA256(data + salt).toString();
  }

  // Generate random salt
  static generateSalt(length: number = 16): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }

  // Generate secure random token
  static generateToken(length: number = 32): string {
    const randomBytes = CryptoJS.lib.WordArray.random(length);
    return CryptoJS.enc.Base64.stringify(randomBytes).replace(/[+/=]/g, '');
  }

  // Generate UUID v4
  static generateUUID(): string {
    const randomBytes = CryptoJS.lib.WordArray.random(16);
    
    // Set version (4) and variant (8, 9, A, or B)
    randomBytes.words[0] = (randomBytes.words[0] & 0xffff0fff) | 0x00004000; // version 4
    randomBytes.words[1] = (randomBytes.words[1] & 0x3fffffff) | 0x80000000; // variant 10xx
    
    const hex = randomBytes.toString(CryptoJS.enc.Hex);
    
    return `${hex.substr(0, 8)}-${hex.substr(8, 4)}-${hex.substr(12, 4)}-${hex.substr(16, 4)}-${hex.substr(20, 12)}`;
  }

  // Secure compare (to prevent timing attacks)
  static secureCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }
    
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    
    return result === 0;
  }

  // HMAC signing
  static sign(data: string, key: string = SECRET_KEY): string {
    return CryptoJS.HmacSHA256(data, key).toString();
  }

  // Verify HMAC signature
  static verifySignature(data: string, signature: string, key: string = SECRET_KEY): boolean {
    const expectedSignature = this.sign(data, key);
    return this.secureCompare(signature, expectedSignature);
  }

  // Password hashing with salt and iterations
  static hashPassword(password: string, salt: string = this.generateSalt(), iterations: number = 10000): { hash: string; salt: string } {
    let hashed = CryptoJS.PBKDF2(password, salt, {
      keySize: 256 / 32,
      iterations: iterations
    });
    
    return {
      hash: hashed.toString(),
      salt: salt
    };
  }

  // Verify password against hash
  static verifyPassword(password: string, hash: string, salt: string, iterations: number = 10000): boolean {
    const newHash = this.hashPassword(password, salt, iterations).hash;
    return this.secureCompare(hash, newHash);
  }

  // Base64 encoding
  static base64Encode(data: string): string {
    return CryptoJS.enc.Utf8.parse(data).toString(CryptoJS.enc.Base64);
  }

  // Base64 decoding
  static base64Decode(data: string): string {
    return CryptoJS.enc.Base64.parse(data).toString(CryptoJS.enc.Utf8);
  }

  // URL-safe Base64 encoding
  static base64UrlEncode(data: string): string {
    return this.base64Encode(data)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  // URL-safe Base64 decoding
  static base64UrlDecode(data: string): string {
    // Add padding if needed
    let padded = data.replace(/-/g, '+').replace(/_/g, '/');
    while (padded.length % 4) {
      padded += '=';
    }
    return this.base64Decode(padded);
  }
}

export default CryptoUtil;
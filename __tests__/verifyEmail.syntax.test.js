// __tests__/verifyEmail.syntax.test.js

const { isValidEmailSyntax, getDomain } = require('../src/validators');

describe('validators.js Syntax Checks', () => {
    describe('isValidEmailSyntax', () => {

        // Valid emails pass:
        it('should validate standard email "a@b.co"', () => {
            expect(isValidEmailSyntax('a@b.co')).toBe(true);
        });

        it('should validate email with plus tag "john.doe+tag@gmail.com"', () => {
            expect(isValidEmailSyntax('john.doe+tag@gmail.com')).toBe(true);
        });

        it('should validate email with special characters "A_B-9@sub.domain.com"', () => {
            expect(isValidEmailSyntax('A_B-9@sub.domain.com')).toBe(true);
        });

        // Invalid emails fail:
        it('should reject empty string', () => {
            expect(isValidEmailSyntax('')).toBe(false);
        });

        it('should reject only whitespace', () => {
            expect(isValidEmailSyntax('   ')).toBe(false);
        });

        it('should reject missing @ symbol "abc.com"', () => {
            expect(isValidEmailSyntax('abc.com')).toBe(false);
        });

        it('should reject multiple @ symbols "a@b@c.com"', () => {
            expect(isValidEmailSyntax('a@b@c.com')).toBe(false);
        });

        it('should reject consecutive dots "a..b@gmail.com"', () => {
            expect(isValidEmailSyntax('a..b@gmail.com')).toBe(false);
        });

        it('should reject domain without dot "a@localhost"', () => {
            expect(isValidEmailSyntax('a@localhost')).toBe(false);
        });

        it('should reject domain ending with dot "a@gmail.com."', () => {
            expect(isValidEmailSyntax('a@gmail.com.')).toBe(false);
        });

        it('should reject email with spaces "a @gmail.com"', () => {
            expect(isValidEmailSyntax('a @gmail.com')).toBe(false);
        });

        it('should reject null or undefined inputs', () => {
            expect(isValidEmailSyntax(null)).toBe(false);
            expect(isValidEmailSyntax(undefined)).toBe(false);
        });

        it('should reject local part length > 64', () => {
            const longLocal = 'a'.repeat(65);
            expect(isValidEmailSyntax(`${longLocal}@gmail.com`)).toBe(false);
        });

        it('should accept local part length <= 64', () => {
            const longLocal = 'a'.repeat(64);
            expect(isValidEmailSyntax(`${longLocal}@gmail.com`)).toBe(true);
        });

        it('should reject total length > 254', () => {
            // 64 + 1 + 190 = 255
            const longLocal = 'a'.repeat(64);
            const longDomain = 'b'.repeat(186) + '.com';
            expect(isValidEmailSyntax(`${longLocal}@${longDomain}`)).toBe(false);
        });
    });

    describe('getDomain', () => {
        it('should extract and lowercase domain from valid email', () => {
            expect(getDomain('User@EXAMPLE.COM')).toBe('example.com');
        });

        it('should return null for invalid empty or space inputs', () => {
            expect(getDomain('')).toBe(null);
            expect(getDomain('   ')).toBe(null);
        });

        it('should return null if no @ symbol', () => {
            expect(getDomain('noat.com')).toBe(null);
        });

        it('should return null if multiple @ symbols', () => {
            expect(getDomain('a@b@c.com')).toBe(null);
        });

        it('should return null for non-string inputs', () => {
            expect(getDomain(123)).toBe(null);
        });
    });
});

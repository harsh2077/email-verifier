const { getDidYouMean } = require('../src/didYouMean');

describe('didYouMean.js', () => {
    it('should return null for null or undefined input', () => {
        expect(getDidYouMean(null)).toBeNull();
        expect(getDidYouMean(undefined)).toBeNull();
    });

    it('should return null for invalid email structure', () => {
        expect(getDidYouMean('notanemail')).toBeNull();
        expect(getDidYouMean('a@b@c.com')).toBeNull();
    });

    it('should handle explicit typo gmial.com -> gmail.com', () => {
        expect(getDidYouMean('test@gmial.com')).toBe('test@gmail.com');
    });

    it('should handle explicit typo outlok.com -> outlook.com', () => {
        expect(getDidYouMean('user@outlok.com')).toBe('user@outlook.com');
    });

    it('should fuzzy match hotmai.com -> hotmail.com', () => {
        expect(getDidYouMean('user@hotmai.com')).toBe('user@hotmail.com');
    });

    it('should return null for a far domain', () => {
        expect(getDidYouMean('user@example.com')).toBeNull();
    });

    it('should preserve local part "john.doe+1@..." when correcting domain', () => {
        expect(getDidYouMean('john.doe+1@gmial.com')).toBe('john.doe+1@gmail.com');
    });

    it('should return null if domain is already a common domain', () => {
        expect(getDidYouMean('test@gmail.com')).toBeNull();
    });
});
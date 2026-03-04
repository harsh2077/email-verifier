const dns = require('dns');
const { getMxRecords } = require('../src/mxLookup');

jest.mock('dns', () => ({
    promises: {
        resolveMx: jest.fn()
    }
}));

describe('mxLookup.js', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should throw an error for invalid domains', async () => {
        await expect(getMxRecords(null)).rejects.toThrow('Invalid domain');
        await expect(getMxRecords(123)).rejects.toThrow('Invalid domain');
    });

    it('should return sorted array of exchanger strings', async () => {
        dns.promises.resolveMx.mockResolvedValue([
            { exchange: 'alt2.gmail-smtp-in.l.google.com', priority: 20 },
            { exchange: 'gmail-smtp-in.l.google.com', priority: 5 },
            { exchange: 'alt1.gmail-smtp-in.l.google.com', priority: 10 }
        ]);

        const result = await getMxRecords('gmail.com');

        expect(result).toEqual([
            'gmail-smtp-in.l.google.com',
            'alt1.gmail-smtp-in.l.google.com',
            'alt2.gmail-smtp-in.l.google.com'
        ]);
    });

    it('should throw throwing readable error on lookup failure', async () => {
        const dnsError = new Error('getaddrinfo ENOTFOUND example.com');
        dnsError.code = 'ENOTFOUND';
        dns.promises.resolveMx.mockRejectedValue(dnsError);

        await expect(getMxRecords('example.com')).rejects.toThrow(
            'MX lookup failed for domain example.com: getaddrinfo ENOTFOUND example.com'
        );
    });

    it('should handle empty returned records safely', async () => {
        dns.promises.resolveMx.mockResolvedValue([]);

        const result = await getMxRecords('example.com');
        expect(result).toEqual([]);
    });
});
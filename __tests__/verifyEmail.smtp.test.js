const dns = require('dns');
const { smtpMailboxCheck } = require('../src/smtpCheck');
const { verifyEmail } = require('../src/verifyEmail');

jest.mock('dns', () => ({
    promises: {
        resolveMx: jest.fn()
    }
}));

jest.mock('../src/smtpCheck', () => ({
    smtpMailboxCheck: jest.fn()
}));

describe('verifyEmail.js Orchestration', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('Edge cases (no internet required)', () => {
        it('should reject empty string with invalid syntax', async () => {
            const res = await verifyEmail('');
            expect(res.result).toBe('invalid');
            expect(res.resultcode).toBe(6);
            expect(res.subresult).toBe('invalid_syntax');
        });

        it('should reject null/undefined', async () => {
            const res1 = await verifyEmail(null);
            expect(res1.result).toBe('invalid');

            const res2 = await verifyEmail(undefined);
            expect(res2.result).toBe('invalid');
        });

        it('should reject multiple @ symbols', async () => {
            const res = await verifyEmail('test@test@gmail.com');
            expect(res.result).toBe('invalid');
            expect(res.subresult).toBe('invalid_syntax');
        });

        it('should detect typo and return didyoumean without MX lookup', async () => {
            const res = await verifyEmail('user@gmial.com');
            expect(res.result).toBe('invalid');
            expect(res.resultcode).toBe(6);
            expect(res.subresult).toBe('typo_detected');
            expect(res.didyoumean).toBe('user@gmail.com');
            // Should completely bypass MX lookup if typo caught
            expect(dns.promises.resolveMx).not.toHaveBeenCalled();
        });
    });

    describe('SMTP Mocked Interactions', () => {
        beforeEach(() => {
            // Mock valid DNS response so we reach SMTP checks
            dns.promises.resolveMx.mockResolvedValue([
                { exchange: 'mail.example.com', priority: 10 }
            ]);
        });

        it('should return valid if smtp status is valid', async () => {
            smtpMailboxCheck.mockResolvedValue({ status: 'valid', subresult: 'mailbox_exists', smtpCode: 250 });

            const res = await verifyEmail('test@example.com');

            expect(res.result).toBe('valid');
            expect(res.resultcode).toBe(1);
            expect(res.subresult).toBe('mailbox_exists');
            expect(res.mxRecords).toEqual(['mail.example.com']);
            expect(smtpMailboxCheck).toHaveBeenCalledWith(expect.objectContaining({ mxHost: 'mail.example.com', email: 'test@example.com' }));
        });

        it('should map 550 to invalid + mailbox_does_not_exist', async () => {
            smtpMailboxCheck.mockResolvedValue({ status: 'invalid', subresult: 'mailbox_does_not_exist', smtpCode: 550 });

            const res = await verifyEmail('notfound@example.com');

            expect(res.result).toBe('invalid');
            expect(res.resultcode).toBe(6);
            expect(res.subresult).toBe('mailbox_does_not_exist');
        });

        it('should map 450 to unknown + greylisted', async () => {
            smtpMailboxCheck.mockResolvedValue({ status: 'unknown', subresult: 'greylisted', smtpCode: 450 });

            const res = await verifyEmail('defer@example.com');

            expect(res.result).toBe('unknown');
            expect(res.resultcode).toBe(3);
            expect(res.subresult).toBe('greylisted');
        });

        it('should handle timeout as unknown + connection_timeout', async () => {
            smtpMailboxCheck.mockResolvedValue({ status: 'unknown', subresult: 'connection_timeout', smtpCode: null });

            const res = await verifyEmail('timeout@example.com');

            expect(res.result).toBe('unknown');
            expect(res.resultcode).toBe(3);
            expect(res.subresult).toBe('connection_timeout');
        });
    });
});
// src/validators.js

function getDomain(email) {
    if (typeof email !== 'string') return null;
    const trimmed = email.trim();
    const parts = trimmed.split('@');
    if (parts.length !== 2) return null;

    const domain = parts[1];
    if (!domain) return null;
    return domain.toLowerCase();
}

function isValidEmailSyntax(email) {
    if (!email || typeof email !== 'string') return false;

    const trimmed = email.trim();
    if (trimmed.length === 0) return false;
    if (trimmed.length > 254) return false;

    // Reject spaces anywhere
    if (trimmed.includes(' ')) return false;

    // Reject '..'
    if (trimmed.includes('..')) return false;

    const parts = trimmed.split('@');
    if (parts.length !== 2) return false;

    const localPart = parts[0];
    const domainPart = parts[1];

    if (!localPart || !domainPart) return false;
    if (localPart.length > 64) return false;

    // Domain must have at least one dot, and not end with a dot
    if (!domainPart.includes('.')) return false;
    if (domainPart.endsWith('.')) return false;
    if (domainPart.startsWith('.')) return false;

    // Practical regex for the whole thing: local@domain.tld
    // Note: we already checked length, spaces, .., and @ count above.
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    return emailRegex.test(trimmed);
}

module.exports = {
    isValidEmailSyntax,
    getDomain
};

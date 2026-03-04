const { getDomain } = require('./validators');
const { levenshtein } = require('./levenshtein');

const COMMON_DOMAINS = [
    'gmail.com',
    'yahoo.com',
    'hotmail.com',
    'outlook.com'
];

const EXPLICIT_TYPOS = {
    'gmial.com': 'gmail.com',
    'yahooo.com': 'yahoo.com',
    'hotmial.com': 'hotmail.com',
    'outlok.com': 'outlook.com'
};

function getDidYouMean(email) {
    if (typeof email !== 'string') return null;
    const domain = getDomain(email);
    if (!domain) return null;

    const parts = email.trim().split('@');
    if (parts.length !== 2) return null;
    const localPart = parts[0];

    let matchedDomain = null;

    if (EXPLICIT_TYPOS[domain]) {
        matchedDomain = EXPLICIT_TYPOS[domain];
    } else {
        for (const commonDomain of COMMON_DOMAINS) {
            if (domain === commonDomain) {
                return null; // Already perfectly matches a common domain, no typo
            }

            const distance = levenshtein(domain, commonDomain);
            if (distance <= 2) {
                matchedDomain = commonDomain;
                break;
            }
        }
    }

    if (matchedDomain && matchedDomain !== domain) {
        return `${localPart}@${matchedDomain}`;
    }

    return null;
}

module.exports = {
    getDidYouMean
};

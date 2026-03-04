const { createBaseResult, finalizeResult } = require("./resultFactory");
const { isValidEmailSyntax, getDomain } = require("./validators");
const { getDidYouMean } = require("./didYouMean");
const { getMxRecords } = require("./mxLookup");
const { smtpMailboxCheck } = require("./smtpCheck");

async function verifyEmail(email, options = {}) {
    const startedAt = Date.now();
    const base = createBaseResult(email);

    // 0) null/undefined/non-string/empty should be handled by validators or here
    // 1) Did You Mean first (per spec example)
    const didyoumean = getDidYouMean(email);
    if (didyoumean) {
        return finalizeResult(base, {
            result: "invalid",
            subresult: "typo_detected",
            didyoumean,
            startedAt
        });
    }

    // 2) Syntax validation
    if (!isValidEmailSyntax(email)) {
        return finalizeResult(base, {
            result: "invalid",
            subresult: "invalid_syntax",
            startedAt
        });
    }

    // 3) Domain extraction
    const domain = getDomain(email);
    if (!domain) {
        return finalizeResult(base, {
            result: "invalid",
            subresult: "invalid_domain",
            startedAt
        });
    }
    base.domain = domain;

    // 4) MX lookup
    let mxRecords;
    try {
        mxRecords = await getMxRecords(domain);
        base.mxRecords = mxRecords;
    } catch (err) {
        return finalizeResult(base, {
            result: "unknown",
            subresult: "mx_lookup_failed",
            error: err.message,
            startedAt
        });
    }

    if (!mxRecords || mxRecords.length === 0) {
        return finalizeResult(base, {
            result: "unknown",
            subresult: "no_mx_records",
            startedAt
        });
    }

    // 5) SMTP check (try first MX; optional: loop over MX list)
    const mxHost = mxRecords[0];

    const smtpResult = await smtpMailboxCheck({
        mxHost,
        email,
        timeoutMs: options.timeoutMs || 8000,
        fromAddress: options.fromAddress || "check@localhost",
        port: options.port || 25
    });

    return finalizeResult(base, {
        result: smtpResult.status,
        subresult: smtpResult.subresult,
        startedAt
    });
}

module.exports = { verifyEmail };
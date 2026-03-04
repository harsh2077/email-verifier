function createBaseResult(email) {
    return {
        email,
        result: "unknown",
        resultcode: 3,
        subresult: "unknown",
        domain: null,
        mxRecords: [],
        executiontime: 0,
        error: null,
        timestamp: new Date().toISOString()
    };
}

function finalizeResult(base, options = {}) {
    const {
        result,
        subresult,
        domain,
        mxRecords,
        error,
        didyoumean,
        startedAt
    } = options;

    if (result !== undefined) base.result = result;
    if (subresult !== undefined) base.subresult = subresult;
    if (domain !== undefined) base.domain = domain;
    if (mxRecords !== undefined) base.mxRecords = mxRecords;

    if (error !== undefined) {
        base.error = error;
    }

    if (didyoumean !== undefined) {
        base.didyoumean = didyoumean;
    }

    // map result -> resultcode: valid=1, unknown=3, invalid=6
    if (base.result === 'valid') base.resultcode = 1;
    else if (base.result === 'invalid') base.resultcode = 6;
    else base.resultcode = 3;

    if (startedAt) {
        const elapsedMs = Date.now() - startedAt;
        base.executiontime = Number((elapsedMs / 1000).toFixed(3));
    }

    base.timestamp = new Date().toISOString();

    return base;
}

module.exports = {
    createBaseResult,
    finalizeResult
};

const dns = require("dns");

async function getMxRecords(domain) {
    if (!domain || typeof domain !== "string") {
        throw new Error("Invalid domain");
    }

    let records;
    try {
        records = await dns.promises.resolveMx(domain);
    } catch (err) {
        throw new Error(`MX lookup failed for domain ${domain}: ${err.message}`);
    }

    if (!Array.isArray(records)) return [];

    records.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

    return records
        .map(r => (r && r.exchange ? String(r.exchange).trim() : ""))
        .filter(Boolean);
}

module.exports = { getMxRecords };
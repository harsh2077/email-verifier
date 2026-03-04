const net = require('net');

async function smtpMailboxCheck({ mxHost, email, timeoutMs = 8000, fromAddress = "check@localhost", port = 25 }) {
    return new Promise((resolve) => {
        let status = 'unknown';
        let subresult = 'unknown';
        let smtpCode = null;

        const socket = new net.Socket();
        let currentStep = 'greeting';

        let timeoutId = setTimeout(() => {
            if (!socket.destroyed) {
                socket.destroy();
            }
            resolve({
                status: 'unknown',
                subresult: 'connection_timeout',
                smtpCode: null
            });
        }, timeoutMs);

        socket.on('error', (err) => {
            clearTimeout(timeoutId);
            if (!socket.destroyed) {
                socket.destroy();
            }
            resolve({
                status: 'unknown',
                subresult: 'connection_error',
                smtpCode: null
            });
        });

        socket.connect(port, mxHost, () => {
            // connection established, waiting for 220
        });

        socket.on('data', (dataBuffer) => {
            const dataStr = dataBuffer.toString('utf-8');
            const lines = dataStr.split('\n').filter(line => line.trim().length > 0);

            // Process the last relevant line (usually contains the semantic code)
            const lastLine = lines[lines.length - 1];
            const match = lastLine.match(/^(\d{3})/);

            if (!match) return; // Wait for full line if chunk was fragmented
            const code = parseInt(match[1], 10);
            smtpCode = code;

            // Handle server responses based on the current step in the SMTP conversation
            if (currentStep === 'greeting') {
                if (code === 220) {
                    currentStep = 'ehlo';
                    socket.write('EHLO localhost\r\n');
                } else {
                    finishConversation(socket, code);
                }
            } else if (currentStep === 'ehlo') {
                if (code === 250) {
                    currentStep = 'mailFrom';
                    socket.write(`MAIL FROM:<${fromAddress}>\r\n`);
                } else {
                    finishConversation(socket, code);
                }
            } else if (currentStep === 'mailFrom') {
                if (code === 250) {
                    currentStep = 'rcptTo';
                    socket.write(`RCPT TO:<${email}>\r\n`);
                } else {
                    finishConversation(socket, code);
                }
            } else if (currentStep === 'rcptTo') {
                // Final logic step: analyze RCPT TO code
                finishConversation(socket, code);
            }
        });

        function finishConversation(sock, code) {
            clearTimeout(timeoutId);

            // Determine validity based on the final code
            if (code === 250 || code === 251) {
                status = 'valid';
                subresult = 'mailbox_exists';
            } else if ([550, 551, 552, 553, 554].includes(code)) {
                status = 'invalid';
                subresult = 'mailbox_does_not_exist';
            } else if ([421, 450, 451, 452].includes(code)) {
                status = 'unknown';
                subresult = 'greylisted';
            } else {
                status = 'unknown';
                subresult = 'unknown';
            }

            // Try to gently quit
            sock.write('QUIT\r\n', () => {
                sock.destroy();
                resolve({ status, subresult, smtpCode: code });
            });
        }

    });
}

module.exports = {
    smtpMailboxCheck
};

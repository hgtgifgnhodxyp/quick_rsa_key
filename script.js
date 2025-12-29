document.addEventListener('DOMContentLoaded', () => {
    const generateBtn = document.getElementById('generateBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const statusEl = document.getElementById('status');
    const publicKeyEl = document.getElementById('publicKey');
    const privateKeyEl = document.getElementById('privateKey');
    const blurOverlay = document.getElementById('blurOverlay');
    const copyBtns = document.querySelectorAll('.copy-btn');

    let currentKeys = {
        publicKey: null,
        privateKey: null,
        generatedAt: null
    };

    // Toggle Private Key Visibility
    blurOverlay.addEventListener('click', () => {
        blurOverlay.classList.add('hidden');
    });

    // Generate Keys
    generateBtn.addEventListener('click', async () => {
        updateStatus('Generating 4096-bit RSA keys... This may take a moment.', 'active');
        generateBtn.disabled = true;
        downloadBtn.disabled = true;

        try {
            // Give UI a moment to update before blocking with valid compute (though Web Crypto is async)
            await new Promise(r => setTimeout(r, 100));

            const keyPair = await window.crypto.subtle.generateKey(
                {
                    name: "RSA-OAEP",
                    modulusLength: 4096,
                    publicExponent: new Uint8Array([1, 0, 1]),
                    hash: "SHA-256"
                },
                true,
                ["encrypt", "decrypt"]
            );

            const exportedPublicKey = await window.crypto.subtle.exportKey(
                "spki",
                keyPair.publicKey
            );

            const exportedPrivateKey = await window.crypto.subtle.exportKey(
                "pkcs8",
                keyPair.privateKey
            );

            const publicKeyPEM = toPem(exportedPublicKey, "PUBLIC KEY");
            const privateKeyPEM = toPem(exportedPrivateKey, "PRIVATE KEY");

            currentKeys = {
                publicKey: publicKeyPEM,
                privateKey: privateKeyPEM,
                generatedAt: new Date()
            };

            publicKeyEl.value = publicKeyPEM;
            privateKeyEl.value = privateKeyPEM;

            // Reset blur
            blurOverlay.classList.remove('hidden');

            updateStatus('Keys Generated Successfully', 'success');
            downloadBtn.disabled = false;

        } catch (error) {
            console.error(error);
            updateStatus('Error generating keys.', 'error');
        } finally {
            generateBtn.disabled = false;
        }
    });

    // Download Keys
    downloadBtn.addEventListener('click', () => {
        if (!currentKeys.publicKey || !currentKeys.privateKey) return;

        const dateStr = currentKeys.generatedAt.toLocaleString();
        const filenameDate = currentKeys.generatedAt.toISOString().replace(/[:.]/g, '-');

        const fileContent = `RSA KEY PAIR GENERATION
Date: ${dateStr}
------------------------------------------------------------

${currentKeys.publicKey}

${currentKeys.privateKey}

------------------------------------------------------------
Generated securely in-browser. Keep your private key safe.
`;

        const blob = new Blob([fileContent], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const tempLink = document.createElement('a');

        tempLink.href = url;
        tempLink.download = `rsa-keys-${filenameDate}.txt`;
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);

        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 100);
    });

    // Copy to Clipboard
    copyBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const targetEl = document.getElementById(targetId);

            if (targetEl && targetEl.value) {
                targetEl.select();
                document.execCommand('copy'); // Fallback/Standard
                //navigator.clipboard.writeText(targetEl.value); // Modern

                const originalText = btn.innerText;
                btn.innerText = 'Copied!';
                setTimeout(() => {
                    btn.innerText = originalText;
                }, 2000);
            }
        });
    });

    function updateStatus(msg, type) {
        statusEl.textContent = msg;
        if (type === 'active') statusEl.style.color = 'var(--accent-color)';
        if (type === 'success') statusEl.style.color = '#10b981'; // Green
        if (type === 'error') statusEl.style.color = '#ef4444'; // Red
    }

    function toPem(keyData, type) {
        const b64 = arrayBufferToBase64(keyData);
        let pem = `-----BEGIN ${type}-----\n`;
        // Break into lines of 64 characters
        for (let i = 0; i < b64.length; i += 64) {
            pem += b64.slice(i, i + 64) + '\n';
        }
        pem += `-----END ${type}-----`;
        return pem;
    }

    function arrayBufferToBase64(buffer) {
        let binary = '';
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }
});

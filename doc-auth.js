document.addEventListener("DOMContentLoaded", () => {
    const container = document.querySelector(".container");
    const encryptedData = container.dataset.secret;

    const lockArea = document.getElementById("lock-area");
    const docViewer = document.getElementById("doc-viewer");
    const passInput = document.getElementById("pass-input");
    const unlockBtn = document.getElementById("unlock-btn");
    const errorMsg = document.getElementById("error-msg");
    const pdfFrame = document.getElementById("pdf-frame");
    const pdfLink = document.getElementById("pdf-link");

    async function tryUnlock() {
        const entered = passInput.value.trim();
        if (!entered) return;

        try {
            const binary = atob(encryptedData);
            const combined = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) combined[i] = binary.charCodeAt(i);

            const salt = combined.slice(0, 16);
            const iv = combined.slice(16, 28);
            const data = combined.slice(28);

            const enc = new TextEncoder();
            const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(entered), "PBKDF2", false, ["deriveKey"]);
            const key = await crypto.subtle.deriveKey(
                { name: "PBKDF2", salt: salt, iterations: 100000, hash: "SHA-256" },
                keyMaterial,
                { name: "AES-GCM", length: 256 },
                false,
                ["decrypt"]
            );

            const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, data);
            const decryptedFile = new TextDecoder().decode(decrypted);

            if (decryptedFile && decryptedFile.endsWith(".pdf")) {
                pdfFrame.src = decryptedFile + "#navpanes=0&view=FitH";
                pdfLink.href = decryptedFile;
                lockArea.style.display = "none";
                docViewer.style.display = "block";
            } else {
                throw new Error("Invalid");
            }
        } catch (e) {
            errorMsg.textContent = "パスワードが正しくありません";
            passInput.value = "";
            passInput.focus();
        }
    }

    unlockBtn.addEventListener("click", tryUnlock);
    passInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") tryUnlock();
    });
});

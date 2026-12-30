// const input = document.getElementById('tokenInput');
const display = document.getElementById('tokenDisplay');
const qr = document.getElementById('qrcode');
const status = document.getElementById('status');

const update = () => {
    const token = "16";
    display.textContent = token || '—';
    qr.replaceChildren();

    new QRCode(qr, { text: token, width: 240, height: 240, correctLevel: QRCode.CorrectLevel.M });
};

update();
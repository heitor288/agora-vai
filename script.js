const STORAGE_KEY = 'nexus_signature_data';
let currentDocBase64 = '';

const canvas = document.getElementById('canvas-assinatura');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('signature-overlay');
const previewImage = document.getElementById('main-doc-preview');

// Configuração do Canvas
ctx.lineWidth = 3;
ctx.lineJoin = 'round';
ctx.lineCap = 'round';
ctx.strokeStyle = '#000000';

let drawing = false;
let isDragging = false;
let startX, startY;

// Navegação entre abas
document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        document.getElementById(`tab-${tabId}`).classList.add('active');
        btn.classList.add('active');
    });
});

// Login Simples
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    document.getElementById('page-login').classList.add('hidden-screen');
    document.getElementById('page-internal').classList.add('active');
});

// Logout
document.getElementById('logout-btn').addEventListener('click', () => location.reload());

// Desenho no Canvas
canvas.addEventListener('mousedown', (e) => {
    drawing = true;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo((e.clientX - rect.left) * (canvas.width/rect.width), (e.clientY - rect.top) * (canvas.height/rect.height));
});

canvas.addEventListener('mousemove', (e) => {
    if (!drawing) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo((e.clientX - rect.left) * (canvas.width/rect.width), (e.clientY - rect.top) * (canvas.height/rect.height));
    ctx.stroke();
});

window.addEventListener('mouseup', () => drawing = false);

document.getElementById('clear-signature-btn').addEventListener('click', () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});

document.getElementById('save-drawn-signature-btn').addEventListener('click', () => {
    localStorage.setItem(STORAGE_KEY, canvas.toDataURL());
    alert('Assinatura salva com sucesso!');
});

// Upload do Documento
document.getElementById('doc-upload').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            currentDocBase64 = ev.target.result;
            previewImage.src = ev.target.result;
            document.getElementById('preview-actions-area').classList.remove('hidden');
            overlay.classList.add('hidden');
        };
        reader.readAsDataURL(file);
    }
});

// Botão de Assinar (Aplica no preview)
document.getElementById('sign-btn').addEventListener('click', () => {
    const savedSig = localStorage.getItem(STORAGE_KEY);
    if (!savedSig) return alert('Por favor, cadastre sua assinatura primeiro.');
    
    overlay.src = savedSig;
    overlay.classList.remove('hidden');
    document.getElementById('signed-actions').classList.remove('hidden');
});

// Drag and Drop da Assinatura no Preview
overlay.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.clientX - overlay.offsetLeft;
    startY = e.clientY - overlay.offsetTop;
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    overlay.style.left = `${e.clientX - startX}px`;
    overlay.style.top = `${e.clientY - startY}px`;
});

window.addEventListener('mouseup', () => isDragging = false);

// --- LÓGICA DE VALIDAÇÃO E DOWNLOAD ---
document.getElementById('download-signed-btn').addEventListener('click', async () => {
    const nomeDest = document.getElementById('nome-completo-destinatario').value.trim();
    const emailDest = document.getElementById('email-destinatario').value.trim();
    const nomeArq = document.getElementById('nome-salvamento').value.trim();

    // VALIDAÇÃO: Só baixa se preencher tudo
    if (!nomeDest || !emailDest || !nomeArq) {
        alert(' Você precisa preencher o Nome do Destinatário, E-mail e o Nome do Arquivo antes de baixar.');
        return;
    }

    // Processo de renderização final para download
    const finalCanvas = document.createElement('canvas');
    const fCtx = finalCanvas.getContext('2d');
    const imgDoc = new Image();
    
    imgDoc.onload = () => {
        finalCanvas.width = imgDoc.naturalWidth;
        finalCanvas.height = imgDoc.naturalHeight;
        fCtx.drawImage(imgDoc, 0, 0);

        const imgSig = new Image();
        imgSig.onload = () => {
            const scaleX = imgDoc.naturalWidth / previewImage.clientWidth;
            const scaleY = imgDoc.naturalHeight / previewImage.clientHeight;
            
            fCtx.drawImage(
                imgSig, 
                parseInt(overlay.style.left) * scaleX, 
                parseInt(overlay.style.top) * scaleY, 
                overlay.clientWidth * scaleX, 
                overlay.clientHeight * scaleY
            );

            // Gerar Link de Download
            const link = document.createElement('a');
            link.download = `${nomeArq}.png`;
            link.href = finalCanvas.toDataURL();
            link.click();

            // Adicionar à tabela de histórico
            registrarHistorico(nomeArq, emailDest);
        };
        imgSig.src = overlay.src;
    };
    imgDoc.src = currentDocBase64;
});

function registrarHistorico(nome, email) {
    const lista = document.getElementById('lista-documentos-salvos');
    const linhaVazia = document.getElementById('linha-vazia');
    if (linhaVazia) linhaVazia.remove();

    const row = `<tr>
        <td class="px-6 py-4 font-bold">${nome}</td>
        <td class="px-6 py-4">${email}</td>
        <td class="px-6 py-4">${new Date().toLocaleDateString()}</td>
    </tr>`;
    lista.insertAdjacentHTML('afterbegin', row);
}
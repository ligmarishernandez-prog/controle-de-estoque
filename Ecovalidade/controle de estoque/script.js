let db;
let todosProdutos = [];   // Guardamos todos os produtos aqui para filtrar rápido

const DB_NAME = "ControleEstoqueDB";
const DB_VERSION = 1;
const STORE_NAME = "produtos";

function abrirBanco() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (e) => {
            db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
                store.createIndex("produto", "produto", { unique: false });
                store.createIndex("categoria", "categoria", { unique: false });
            }
        };

        request.onsuccess = (e) => { db = e.target.result; resolve(); };
        request.onerror = (e) => reject(e.target.error);
    });
}

async function salvarProduto(produto, preco, quantidade, categoria) {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    const item = {
        produto: produto.trim(),
        preco: parseFloat(preco),
        quantidade: parseInt(quantidade),
        categoria: categoria.trim(),
        data: new Date().toISOString()
    };

    return new Promise((resolve, reject) => {
        store.put(item).onsuccess = () => resolve();
        store.put(item).onerror = (e) => reject(e);
    });
}

async function carregarEstoque() {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
        todosProdutos = request.result;
        filtrarProdutos();   // Mostra todos inicialmente
    };
}

// ==================== FUNÇÃO DE BUSCA ====================
function filtrarProdutos() {
    const termo = document.getElementById("campoBusca").value.toLowerCase().trim();
    const tbody = document.getElementById("tbody");
    const mensagemVazia = document.getElementById("mensagemVazia");
    let totalGeral = 0;

    tbody.innerHTML = "";

    const filtrados = todosProdutos.filter(p =>
        p.produto.toLowerCase().includes(termo) ||
        p.categoria.toLowerCase().includes(termo)
    );

    if (filtrados.length === 0) {
        mensagemVazia.style.display = "block";
        document.getElementById("totalGeral").innerHTML = "";
        return;
    }

    mensagemVazia.style.display = "none";

    // Ordena do mais recente para o mais antigo
    filtrados.sort((a, b) => new Date(b.data) - new Date(a.data));

    filtrados.forEach(p => {
        const valorTotal = p.preco * p.quantidade;
        totalGeral += valorTotal;

        const dataFormatada = new Date(p.data).toLocaleString('pt-BR');

        const row = document.createElement("tr");
        row.innerHTML = `
            <td><strong>#${p.id}</strong></td>
            <td><strong>${p.produto}</strong></td>
            <td>${p.categoria}</td>
            <td>R$ ${p.preco.toFixed(2)}</td>
            <td class="${p.quantidade < 5 ? 'low-stock' : ''}">${p.quantidade} un</td>
            <td><strong>R$ ${valorTotal.toFixed(2)}</strong></td>
            <td>${dataFormatada}</td>
            <td class="actions">
                <button onclick="editarProduto(${p.id})" style="background:#eab308;">✏️</button>
                <button onclick="excluirProduto(${p.id})" class="btn-delete">🗑️</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    document.getElementById("totalGeral").innerHTML = `
        <strong class="total">Valor Total em Estoque: R$ ${totalGeral.toFixed(2)}</strong>
    `;
}

async function excluirProduto(id) {
    if (!confirm("Deseja excluir este produto?")) return;
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => {
        alert("Produto excluído!");
        carregarEstoque();
    };
}

async function editarProduto(id) {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(id);

    request.onsuccess = () => {
        const p = request.result;
        if (!p) return;

        const novoProduto = prompt("Nome do produto:", p.produto);
        if (novoProduto === null) return;
        const novoPreco = prompt("Preço unitário:", p.preco);
        if (novoPreco === null) return;
        const novaQtd = prompt("Quantidade:", p.quantidade);
        if (novaQtd === null) return;
        const novaCategoria = prompt("Categoria:", p.categoria);
        if (novaCategoria === null) return;

        p.produto = novoProduto.trim();
        p.preco = parseFloat(novoPreco);
        p.quantidade = parseInt(novaQtd);
        p.categoria = novaCategoria.trim();

        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).put(p);
        tx.oncomplete = () => {
            alert("Produto atualizado!");
            carregarEstoque();
        };
    };
}

async function limparEstoque() {
    if (!confirm(" APAGAR TODO O ESTOQUE?\nEsta ação não pode ser desfeita.")) return;
    db.transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).clear();
    alert("Estoque limpo!");
    carregarEstoque();
}

// Inicialização
async function iniciar() {
    await abrirBanco();
    carregarEstoque();

    const form = document.getElementById("formEstoque");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const produto = document.getElementById("produto").value;
        const preco = document.getElementById("preco").value;
        const quantidade = document.getElementById("quantidade").value;
        const categoria = document.getElementById("categoria").value;

        await salvarProduto(produto, preco, quantidade, categoria);
        alert(" Produto salvo com sucesso!");
        form.reset();
        document.getElementById("quantidade").value = 1;
        carregarEstoque();
    });
}



/* ========================================
   CONFIGURAÇÃO SUPABASE
======================================== */

const SUPABASE_URL = 'https://jivgdkgkpwlkxydvmtay.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Jrl0_hJvkAjfErhqVbR1Qw_HgtA3jx1';

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

/* ========================================
   BACKEND
======================================== */

const API_URL = 'http://localhost:3000/api/transactions';

/* ========================================
   ELEMENTOS
======================================== */

const authScreen = document.getElementById('auth-screen');
const appContainer = document.getElementById('app-container');

const loginArea = document.getElementById('login-area');
const registerArea = document.getElementById('register-area');
const recoveryArea = document.getElementById('recovery-area');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const recoveryForm = document.getElementById('recovery-form');

const authMessage = document.getElementById('auth-message');

const form = document.getElementById('transaction-form');
const modal = document.getElementById('transaction-modal');
const modalTitle = document.getElementById('modal-title');

const description = document.getElementById('description');
const amount = document.getElementById('amount');
const type = document.getElementById('type');
const category = document.getElementById('category');
const date = document.getElementById('date');
const transactionId = document.getElementById('transaction-id');

const recentTable = document.getElementById('recent-transactions');
const allTable = document.getElementById('all-transactions');

const saveButton = document.getElementById('save-button');

let transactions = [];
let currentUser = null;
let currentUserId = null;

/* ========================================
   CONTROLE DAS TELAS
======================================== */

function showApp(user) {
    currentUser = user;
    currentUserId = user.id;

    authScreen.classList.add('hidden');
    appContainer.classList.remove('hidden');

    updateUserInfo(user);
}

function showLogin() {
    currentUser = null;
    currentUserId = null;
    transactions = [];

    appContainer.classList.add('hidden');
    authScreen.classList.remove('hidden');

    showAuthArea(loginArea);

    updateDashboard();
    renderTransactions();

    loginForm.reset();
}

/* ========================================
   MENSAGENS
======================================== */

function authFeedback(message, type = '') {
    authMessage.textContent = message;
    authMessage.className = 'auth-message';

    if (type) {
        authMessage.classList.add(type);
    }
}

function showAuthArea(area) {
    loginArea.classList.add('hidden');
    registerArea.classList.add('hidden');
    recoveryArea.classList.add('hidden');

    area.classList.remove('hidden');

    authFeedback('');
}

/* ========================================
   LOGIN
======================================== */

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('login-email')
        .value.trim();

    const password = document.getElementById('login-password')
        .value;

    const button = loginForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = 'Entrando...';

    try {
        const { error } = await supabaseClient.auth
            .signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        authFeedback('Login realizado com sucesso!', 'success');

    } catch (error) {
        authFeedback(error.message, 'error');

    } finally {
        button.disabled = false;
        button.textContent = 'Entrar';
    }
});

/* ========================================
   CADASTRO
======================================== */

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('register-email')
        .value.trim();

    const password = document.getElementById('register-password')
        .value;

    const confirmPassword = document.getElementById(
        'register-confirm-password'
    ).value;

    const button = registerForm.querySelector(
        'button[type="submit"]'
    );

    if (password !== confirmPassword) {
        authFeedback('As senhas não são iguais.', 'error');
        return;
    }

    if (password.length < 6) {
        authFeedback(
            'A senha precisa ter pelo menos 6 caracteres.',
            'error'
        );
        return;
    }

    button.disabled = true;
    button.textContent = 'Criando conta...';

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password
        });

        if (error) throw error;

        if (data.session) {
            authFeedback('Conta criada com sucesso!', 'success');
        } else {
            authFeedback(
                'Conta criada! Verifique seu e-mail para confirmar o cadastro.',
                'success'
            );
        }

        registerForm.reset();

    } catch (error) {
        authFeedback(error.message, 'error');

    } finally {
        button.disabled = false;
        button.textContent = 'Criar conta';
    }
});

/* ========================================
   RECUPERAÇÃO DE SENHA
======================================== */

recoveryForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('recovery-email')
        .value.trim();

    const button = recoveryForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = 'Enviando...';

    try {
        const { error } = await supabaseClient.auth
            .resetPasswordForEmail(email, {
                redirectTo: window.location.origin
            });

        if (error) throw error;

        authFeedback(
            'Se o e-mail estiver cadastrado, você receberá o link de recuperação.',
            'success'
        );

    } catch (error) {
        authFeedback(error.message, 'error');

    } finally {
        button.disabled = false;
        button.textContent = 'Enviar link';
    }
});

/* ========================================
   NAVEGAÇÃO LOGIN
======================================== */

document.getElementById('show-register')
    .addEventListener('click', () => {
        showAuthArea(registerArea);
    });

document.getElementById('show-recovery')
    .addEventListener('click', () => {
        showAuthArea(recoveryArea);
    });

document.getElementById('back-login')
    .addEventListener('click', () => {
        showAuthArea(loginArea);
    });

document.getElementById('back-login-2')
    .addEventListener('click', () => {
        showAuthArea(loginArea);
    });

/* ========================================
   INFORMAÇÕES DO USUÁRIO
======================================== */

function updateUserInfo(user) {
    const email = user.email || 'Usuário';

    document.getElementById('user-name').textContent = email;

    document.getElementById('user-avatar').textContent =
        email.charAt(0).toUpperCase();
}

/* ========================================
   LOGOUT
======================================== */

document.getElementById('logout-button')
    .addEventListener('click', async () => {

        const confirmed = confirm(
            'Deseja realmente sair da sua conta?'
        );

        if (!confirmed) return;

        try {
            const { error } = await supabaseClient.auth.signOut();

            if (error) throw error;

        } catch (error) {
            showToast(error.message);
        }
    });

/* ========================================
   FORMATAÇÃO
======================================== */

function formatMoney(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function getLocalDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    if (!value) return '--/--/----';

    const parts = String(value).substring(0, 10).split('-');

    if (parts.length !== 3) return value;

    const [year, month, day] = parts;

    return `${day}/${month}/${year}`;
}

/* ========================================
   TOAST
======================================== */

function showToast(message) {
    const toast = document.getElementById('toast');

    toast.textContent = message;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/* ========================================
   REQUISIÇÕES AO BACKEND
======================================== */

async function apiRequest(url, options = {}) {
    const { data: { session } } =
        await supabaseClient.auth.getSession();

    if (!session) {
        throw new Error('Sua sessão expirou. Faça login novamente.');
    }

    let response;

    try {
        response = await fetch(url, {
            ...options,

            headers: {
                ...(options.body ? {
                    'Content-Type': 'application/json'
                } : {}),

                Authorization: `Bearer ${session.access_token}`,

                ...options.headers
            }
        });

    } catch {
        throw new Error('Não foi possível conectar ao Backend.');
    }

    const responseText = await response.text();

    let data = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = responseText;
        }
    }

    if (!response.ok) {
        const message =
            typeof data === 'object' && data !== null
                ? data.error || data.message
                : data;

        throw new Error(message || `Erro HTTP ${response.status}`);
    }

    return data;
}

/* ========================================
   CARREGAR MOVIMENTAÇÕES
======================================== */

async function loadTransactions() {
    if (!currentUser) return;

    recentTable.innerHTML = `
        <tr>
            <td colspan="6" class="empty-message">
                Carregando...
            </td>
        </tr>
    `;

    allTable.innerHTML = recentTable.innerHTML;

    try {
        const result = await apiRequest(API_URL);

        transactions = Array.isArray(result)
            ? result
            : Array.isArray(result?.data)
                ? result.data
                : [];

        transactions.sort((a, b) =>
            String(b.date).localeCompare(String(a.date))
        );

        updateDashboard();
        renderTransactions();

    } catch (error) {
        const message = document.createElement('tr');
        const cell = document.createElement('td');

        cell.colSpan = 6;
        cell.className = 'empty-message';
        cell.textContent = error.message;

        message.appendChild(cell);

        recentTable.innerHTML = '';
        allTable.innerHTML = '';

        recentTable.appendChild(message.cloneNode(true));
        allTable.appendChild(message);

        updateDashboard();

        showToast(error.message);
    }
}

/* ========================================
   DASHBOARD
======================================== */

function updateDashboard() {
    const income = transactions
        .filter(item => item.type === 'income')
        .reduce((total, item) => total + Number(item.amount), 0);

    const expense = transactions
        .filter(item => item.type === 'expense')
        .reduce((total, item) => total + Number(item.amount), 0);

    const balance = income - expense;

    document.getElementById('total-balance').textContent =
        formatMoney(balance);

    document.getElementById('total-income').textContent =
        formatMoney(income);

    document.getElementById('total-expense').textContent =
        formatMoney(expense);
}

/* ========================================
   CRIAR LINHA
======================================== */

function createRow(item) {
    const isIncome = item.type === 'income';

    const tr = document.createElement('tr');

    const descriptionCell = document.createElement('td');
    descriptionCell.textContent = item.description || '';
    tr.appendChild(descriptionCell);

    const categoryCell = document.createElement('td');
    categoryCell.textContent = item.category || '';
    tr.appendChild(categoryCell);

    const dateCell = document.createElement('td');
    dateCell.textContent = formatDate(item.date);
    tr.appendChild(dateCell);

    const typeCell = document.createElement('td');

    const badge = document.createElement('span');

    badge.className = `type-badge ${
        isIncome ? 'type-income' : 'type-expense'
    }`;

    badge.textContent = isIncome ? 'Receita' : 'Despesa';

    typeCell.appendChild(badge);
    tr.appendChild(typeCell);

    const amountCell = document.createElement('td');

    amountCell.textContent =
        `${isIncome ? '+' : '-'} ${formatMoney(item.amount)}`;

    amountCell.style.color = isIncome ? '#16a36a' : '#e05252';

    tr.appendChild(amountCell);

    const actionsCell = document.createElement('td');
    const actions = document.createElement('div');

    actions.className = 'action-buttons';

    const editButton = document.createElement('button');

    editButton.type = 'button';
    editButton.className = 'edit-btn';
    editButton.textContent = 'Editar';

    editButton.addEventListener('click', () => {
        editTransaction(item.id);
    });

    const deleteButton = document.createElement('button');

    deleteButton.type = 'button';
    deleteButton.className = 'delete-btn';
    deleteButton.textContent = 'Excluir';

    deleteButton.addEventListener('click', () => {
        deleteTransaction(item.id);
    });

    actions.append(editButton, deleteButton);
    actionsCell.appendChild(actions);
    tr.appendChild(actionsCell);

    return tr;
}

/* ========================================
   RENDERIZAÇÃO
======================================== */

function renderTransactions() {
    recentTable.innerHTML = '';
    allTable.innerHTML = '';

    const recent = transactions.slice(0, 5);

    if (recent.length === 0) {
        recentTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Nenhuma movimentação cadastrada.
                </td>
            </tr>
        `;
    } else {
        recent.forEach(item => {
            recentTable.appendChild(createRow(item));
        });
    }

    const searchElement = document.getElementById('search');
    const typeElement = document.getElementById('filter-type');
    const categoryElement = document.getElementById('filter-category');

    const search = searchElement.value.trim().toLowerCase();
    const filterType = typeElement.value;
    const filterCategory = categoryElement.value;

    const filtered = transactions.filter(item => {
        const matchesSearch = String(item.description || '')
            .toLowerCase()
            .includes(search);

        const matchesType =
            filterType === 'all' || item.type === filterType;

        const matchesCategory =
            filterCategory === 'all' || item.category === filterCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    if (filtered.length === 0) {
        allTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    Nenhuma movimentação encontrada.
                </td>
            </tr>
        `;
    } else {
        filtered.forEach(item => {
            allTable.appendChild(createRow(item));
        });
    }
}

/* ========================================
   MODAL
======================================== */

function openModal() {
    form.reset();

    transactionId.value = '';

    modalTitle.textContent = 'Nova movimentação';

    saveButton.textContent = 'Salvar movimentação';

    date.value = getLocalDate();

    modal.classList.remove('hidden');
}

function closeModal() {
    modal.classList.add('hidden');

    form.reset();

    transactionId.value = '';
}

/* ========================================
   SALVAR MOVIMENTAÇÃO
======================================== */

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const id = transactionId.value;

    const data = {
        description: description.value.trim(),
        amount: Number(amount.value),
        type: type.value,
        category: category.value,
        date: date.value
    };

    if (
        !data.description ||
        !Number.isFinite(data.amount) ||
        data.amount <= 0 ||
        !data.date ||
        !['income', 'expense'].includes(data.type)
    ) {
        showToast('Preencha todos os campos corretamente.');
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = 'Salvando...';

    try {
        if (id) {
            await apiRequest(
                `${API_URL}/${encodeURIComponent(id)}`,
                {
                    method: 'PUT',
                    body: JSON.stringify(data)
                }
            );

            showToast('Movimentação atualizada!');

        } else {
            await apiRequest(API_URL, {
                method: 'POST',
                body: JSON.stringify(data)
            });

            showToast('Movimentação cadastrada!');
        }

        closeModal();

        await loadTransactions();

    } catch (error) {
        showToast(error.message);

    } finally {
        saveButton.disabled = false;

        saveButton.textContent = transactionId.value
            ? 'Salvar alterações'
            : 'Salvar movimentação';
    }
});

/* ========================================
   EDITAR
======================================== */

function editTransaction(id) {
    const item = transactions.find(
        transaction => String(transaction.id) === String(id)
    );

    if (!item) {
        showToast('Movimentação não encontrada.');
        return;
    }

    transactionId.value = item.id;

    description.value = item.description;
    amount.value = item.amount;
    type.value = item.type;
    category.value = item.category;
    date.value = String(item.date).substring(0, 10);

    modalTitle.textContent = 'Editar movimentação';

    saveButton.textContent = 'Salvar alterações';

    modal.classList.remove('hidden');
}

/* ========================================
   EXCLUIR
======================================== */

async function deleteTransaction(id) {
    const confirmed = confirm(
        'Tem certeza que deseja excluir esta movimentação?'
    );

    if (!confirmed) return;

    try {
        await apiRequest(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: 'DELETE'
            }
        );

        showToast('Movimentação excluída!');

        await loadTransactions();

    } catch (error) {
        showToast(error.message);
    }
}

/* ========================================
   NAVEGAÇÃO DO APLICATIVO
======================================== */

document.querySelectorAll('.menu-item').forEach(link => {
    link.addEventListener('click', (event) => {
        event.preventDefault();

        const section = link.dataset.section;

        document.querySelectorAll('.page-section').forEach(page => {
            page.classList.add('hidden');
        });

        const targetSection = document.getElementById(section);

        if (!targetSection) return;

        targetSection.classList.remove('hidden');

        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });

        link.classList.add('active');

        document.getElementById('page-title').textContent =
            section === 'dashboard'
                ? 'Dashboard'
                : 'Movimentações';
    });
});

/* ========================================
   BOTÕES
======================================== */

document.getElementById('open-modal')
    .addEventListener('click', openModal);

document.getElementById('open-modal-2')
    .addEventListener('click', openModal);

document.getElementById('close-modal')
    .addEventListener('click', closeModal);

document.getElementById('cancel-modal')
    .addEventListener('click', closeModal);

document.getElementById('see-all')
    .addEventListener('click', () => {
        document.querySelector(
            '[data-section="transactions"]'
        ).click();
    });

document.getElementById('search')
    .addEventListener('input', renderTransactions);

document.getElementById('filter-type')
    .addEventListener('change', renderTransactions);

document.getElementById('filter-category')
    .addEventListener('change', renderTransactions);

modal.addEventListener('click', (event) => {
    if (event.target === modal) {
        closeModal();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeModal();
    }
});

/* ========================================
   CONTROLE CENTRAL DA SESSÃO
======================================== */

async function handleSession(session) {
    if (session && session.user) {

        if (currentUserId === session.user.id) {
            return;
        }

        showApp(session.user);

        await loadTransactions();

    } else {
        if (currentUserId !== null || !appContainer.classList.contains('hidden')) {
            showLogin();
        } else {
            showLogin();
        }
    }
}

/* ========================================
   INICIALIZAÇÃO
======================================== */

// Garante que o app não apareça antes da autenticação.
appContainer.classList.add('hidden');
authScreen.classList.remove('hidden');

// Monitora alterações na sessão.
supabaseClient.auth.onAuthStateChange((event, session) => {
    setTimeout(() => {
        handleSession(session);
    }, 0);
});

// Verifica a sessão existente.
(async function initializeAuth() {
    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        await handleSession(data.session);

    } catch (error) {
        showLogin();
        authFeedback(error.message, 'error');
    }
})();
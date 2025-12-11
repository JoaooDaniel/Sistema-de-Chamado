// --- CONFIGURAÇÃO INICIAL E CHAVES DO STORAGE ---
const STORAGE_KEY_USERS = 'helpdesk_users';
const STORAGE_KEY_TICKETS = 'helpdesk_tickets';
const STORAGE_KEY_SESSION = 'helpdesk_session';

// Carrega dados ou inicia vazio
let users = JSON.parse(localStorage.getItem(STORAGE_KEY_USERS)) || [];
let tickets = JSON.parse(localStorage.getItem(STORAGE_KEY_TICKETS)) || [];
let currentUser = JSON.parse(localStorage.getItem(STORAGE_KEY_SESSION)) || null;

// --- CORREÇÃO: FORÇAR CRIAÇÃO DO ADMIN ---
// Verifica se já existe alguém com username 'admin'. Se não tiver, cria agora.
const adminExists = users.find(u => u.username === 'admin');

if (!adminExists) {
    const adminUser = {
        id: 1,
        name: 'Administrador TI',
        username: 'admin',    // LOGIN
        password: '1234',     // SENHA
        role: 'admin'         // PERMISSÃO
    };
    
    // Adiciona o admin na lista e salva
    users.push(adminUser);
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    console.log("Usuário Admin recriado com sucesso!");
}

function checkAuth() {
    const authContainer = document.getElementById('auth-screens');
    const appContainer = document.getElementById('app-screens');

    if (currentUser) {
        authContainer.classList.add('hidden');
        appContainer.classList.remove('hidden');
        loadUserProfile();
        renderTable(); 
        
        // Se for admin, carrega tabela de usuarios tambem
        if(currentUser.role === 'admin') renderUserTable();

        navigate('dashboard');
    } else {
        authContainer.classList.remove('hidden');
        appContainer.classList.add('hidden');
        toggleAuthScreens('login');
    }
}

function handleLogin(e) {
    e.preventDefault();
    const usernameInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value;

    const user = users.find(u => u.username === usernameInput && u.password === passwordInput);

    if (user) {
        currentUser = user;
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
        checkAuth();
    } else {
        alert('Dados incorretos.');
    }
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;

    if (users.find(u => u.username === username)) {
        alert('Este nome de usuário já está em uso.');
        return;
    }

    const newUser = {
        id: Date.now(),
        name: name,
        username: username,
        password: password,
        role: 'user' // Padrão: Usuário Comum
    };

    users.push(newUser);
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    
    currentUser = newUser;
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(newUser));
    alert('Conta criada com sucesso!');
    checkAuth();
}

function logout() {
    currentUser = null;
    localStorage.removeItem(STORAGE_KEY_SESSION);
    checkAuth();
}

function toggleAuthScreens(screen) {
    document.getElementById('view-login').classList.add('hidden');
    document.getElementById('view-register').classList.add('hidden');
    document.getElementById(`view-${screen}`).classList.remove('hidden');
    document.querySelectorAll('input').forEach(i => i.value = '');
}

// ==================================================
// 2. DASHBOARD (Chamados)
// ==================================================

function loadUserProfile() {
    document.getElementById('user-name').innerText = currentUser.name;
    document.getElementById('user-initials').innerText = currentUser.name.substring(0,2).toUpperCase();
    
    const roleLabel = currentUser.role === 'admin' ? 'Técnico / Admin' : 'Colaborador';
    document.getElementById('user-role-label').innerText = roleLabel;

    const badge = document.getElementById('admin-badge');
    const usersLink = document.getElementById('nav-users');

    // Se for admin, mostra badge e link de gestão de equipe
    if (currentUser.role === 'admin') {
        badge.classList.remove('hidden');
        badge.classList.add('flex');
        usersLink.classList.remove('hidden');
        usersLink.classList.add('flex');
    } else {
        badge.classList.add('hidden');
        badge.classList.remove('flex');
        usersLink.classList.add('hidden');
        usersLink.classList.remove('flex');
    }
}

function renderTable() {
    const tbody = document.getElementById('ticket-table-body');
    tbody.innerHTML = '';

    let visibleTickets = tickets;
    if (currentUser.role !== 'admin') {
        visibleTickets = tickets.filter(t => t.ownerId === currentUser.id);
    }
    visibleTickets.sort((a,b) => new Date(b.fullDate) - new Date(a.fullDate));

    if (visibleTickets.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center py-12 text-gray-400">Nenhum chamado encontrado.</td></tr>`;
    } else {
        visibleTickets.forEach(t => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-gray-50 border-b border-gray-50 bg-white';
            
            let statusHTML = '';
            if (currentUser.role === 'admin') {
                statusHTML = `
                    <div class="relative w-36">
                        <select onchange="updateTicketStatus('${t.id}', this.value)" 
                                class="w-full text-xs font-bold rounded px-2 py-1.5 border-0 cursor-pointer outline-none appearance-none ${getStatusColor(t.status)} pl-6 shadow-sm">
                            <option value="Aberto" ${t.status === 'Aberto' ? 'selected' : ''}>Aberto</option>
                            <option value="Em andamento" ${t.status === 'Em andamento' ? 'selected' : ''}>Em andamento</option>
                            <option value="Resolvido" ${t.status === 'Resolvido' ? 'selected' : ''}>Resolvido</option>
                        </select>
                        <span class="absolute left-2 top-1.5 pointer-events-none text-current opacity-60">●</span>
                    </div>
                `;
            } else {
                statusHTML = `<span class="px-2.5 py-1 rounded-md text-xs font-bold border border-transparent ${getStatusColor(t.status)}">${t.status}</span>`;
            }

            tr.innerHTML = `
                <td class="p-4 font-mono text-xs text-blue-600 font-bold">${t.id}</td>
                <td class="p-4">
                    <p class="text-gray-900 font-medium text-sm">${t.ownerName}</p>
                    <p class="text-xs text-gray-400">${t.dept}</p>
                </td>
                <td class="p-4 text-gray-700 text-sm font-medium">${t.subject}</td>
                <td class="p-4">${statusHTML}</td>
                <td class="p-4 text-xs">
                    <span class="${t.priority === 'Alta' ? 'text-red-600 font-bold bg-red-50 px-2 py-0.5 rounded border border-red-100' : 'text-gray-500'}">${t.priority}</span>
                </td>
                <td class="p-4 text-right text-xs text-gray-400 font-mono">${t.date}</td>
            `;
            tbody.appendChild(tr);
        });
    }
    updateStats(visibleTickets);
}

function updateTicketStatus(ticketId, newStatus) {
    if (currentUser.role !== 'admin') return alert("Sem permissão.");
    const ticketIndex = tickets.findIndex(t => t.id === ticketId);
    if (ticketIndex > -1) {
        tickets[ticketIndex].status = newStatus;
        localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(tickets));
        renderTable();
    }
}

function handleCreateTicket(e) {
    e.preventDefault();
    const newTicket = {
        id: '#' + Math.floor(Math.random() * 90000 + 10000), 
        ownerId: currentUser.id,
        ownerName: currentUser.name, 
        subject: document.getElementById('input-subject').value, 
        dept: document.getElementById('input-dept').value, 
        priority: document.getElementById('input-priority').value, 
        desc: document.getElementById('input-desc').value,
        status: 'Aberto',
        date: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}),
        fullDate: new Date().toISOString() 
    };
    tickets.push(newTicket);
    localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(tickets));
    document.getElementById('form-ticket').reset();
    renderTable();
    navigate('dashboard');
    alert('Chamado criado com sucesso!');
}

// ==================================================
// 3. GESTÃO DE USUÁRIOS (Nova Funcionalidade)
// ==================================================

function renderUserTable() {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = '';

    users.forEach(u => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-50 border-b border-gray-50 bg-white';
        
        // Define o texto e a cor do badge de cargo
        const isAdm = u.role === 'admin';
        const roleBadge = isAdm 
            ? '<span class="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-bold border border-purple-200">Técnico / Admin</span>' 
            : '<span class="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium border border-gray-200">Colaborador</span>';

        // Define o botão de ação (Promover ou Rebaixar)
        // Não permite alterar o próprio usuário logado para evitar bloqueio acidental
        let actionBtn = '';
        if (u.id === currentUser.id) {
            actionBtn = `<span class="text-xs text-gray-400 italic">Você</span>`;
        } else {
            if (isAdm) {
                actionBtn = `<button onclick="toggleUserRole(${u.id})" class="text-xs text-red-600 hover:text-red-800 font-medium hover:underline">Rebaixar a Colaborador</button>`;
            } else {
                actionBtn = `<button onclick="toggleUserRole(${u.id})" class="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline">Promover a Admin</button>`;
            }
        }

        tr.innerHTML = `
            <td class="p-4 text-gray-900 font-medium">${u.name}</td>
            <td class="p-4 text-gray-500 font-mono text-xs">${u.username}</td>
            <td class="p-4">${roleBadge}</td>
            <td class="p-4 text-right">${actionBtn}</td>
        `;
        tbody.appendChild(tr);
    });
}

function toggleUserRole(userId) {
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    // Troca o papel
    const currentRole = users[userIndex].role;
    users[userIndex].role = currentRole === 'admin' ? 'user' : 'admin';

    // Salva e atualiza
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
    renderUserTable();
    alert(`Permissão de ${users[userIndex].name} alterada com sucesso!`);
}

// ==================================================
// 4. UTILITÁRIOS
// ==================================================

function getStatusColor(status) {
    const map = {
        'Aberto': 'bg-blue-50 text-blue-700 ring-1 ring-blue-700/10',
        'Em andamento': 'bg-amber-50 text-amber-700 ring-1 ring-amber-700/10',
        'Resolvido': 'bg-green-50 text-green-700 ring-1 ring-green-700/10'
    };
    return map[status] || 'bg-gray-100 text-gray-600';
}

function updateStats(currentList) {
    document.getElementById('stat-open').innerText = currentList.filter(t => t.status === 'Aberto').length;
    document.getElementById('stat-progress').innerText = currentList.filter(t => t.status === 'Em andamento').length;
    document.getElementById('stat-resolved').innerText = currentList.filter(t => t.status === 'Resolvido').length;
}

function navigate(screen) {
    const titles = { 'dashboard': 'Painel de Controle', 'new-ticket': 'Abrir Chamado', 'users': 'Gestão de Equipe' };
    document.getElementById('page-title').innerText = titles[screen];

    document.getElementById('view-dashboard').classList.add('hidden');
    document.getElementById('view-new-ticket').classList.add('hidden');
    document.getElementById('view-users').classList.add('hidden'); // Esconde a nova tela
    
    document.getElementById(`view-${screen}`).classList.remove('hidden');

    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.remove('bg-blue-50', 'text-blue-700');
        el.classList.add('text-gray-500');
    });
    
    const activeNav = document.getElementById(`nav-${screen}`);
    if(activeNav) {
        activeNav.classList.remove('text-gray-500');
        activeNav.classList.add('bg-blue-50', 'text-blue-700');
    }
}

function toggleSidebar() {
    const sb = document.getElementById('sidebar');
    sb.classList.toggle('-translate-x-full');
    document.getElementById('overlay').classList.toggle('hidden');
}

checkAuth();
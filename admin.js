const SUPABASE_URL = 'https://ftwgxoifpkvpuuctnedg.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0d2d4b2lmcGt2cHV1Y3RuZWRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDc0NjEsImV4cCI6MjExMTcyMzQ2MX0.Axzzm7NwlnP8LiIFUIv36-MGp_biUfjj8mYHn_kkm6o';
const supabaseCliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const SENHA_ADMIN = 'baseforte2026';

function verificarAutenticacao() {
  const container = document.querySelector('.container');
  const loginScreen = document.getElementById('login-screen');

  if (sessionStorage.getItem('admin_autenticado') === 'true') {
    if (loginScreen) loginScreen.style.display = 'none';
    if (container) container.style.display = 'block';
    carregarAgendamentos();
  } else {
    if (container) container.style.display = 'none';
    if (loginScreen) loginScreen.style.display = 'flex';
    const senhaInput = document.getElementById('senha-input');
    if (senhaInput) senhaInput.focus();
  }
}

function verificarSenha(event) {
  if (event) event.preventDefault();
  const input = document.getElementById('senha-input');
  const erro = document.getElementById('erro-senha');
  const senha = input ? input.value : '';

  if (senha === SENHA_ADMIN) {
    sessionStorage.setItem('admin_autenticado', 'true');
    if (erro) erro.textContent = '';
    verificarAutenticacao();
  } else {
    if (erro) erro.textContent = 'Senha incorreta';
    if (input) {
      input.value = '';
      input.focus();
    }
  }
}

let todosAgendamentos = [];

async function carregarAgendamentos() {
  const lista = document.getElementById('lista');
  lista.innerHTML = '<div class="empty-state"><h3>Buscando agendamentos...</h3></div>';
  try {
    const { data, error } = await supabaseCliente
      .from('agendamentos')
      .select('*');
    if (error) throw error;
    todosAgendamentos = data || [];
    filtrarAgendamentos();
  } catch (err) {
    lista.innerHTML = '<div class="empty-state"><h3 style="color:#ef4444;">Erro ao carregar agendamentos</h3><p>' + err.message + '</p></div>';
  }
}

function limparFiltros() {
  document.getElementById('filtro-busca').value = '';
  document.getElementById('filtro-modalidade').value = '';
  document.getElementById('filtro-tipo').value = '';
  document.getElementById('filtro-horario').value = '';
  document.getElementById('filtro-dia').value = '';
  filtrarAgendamentos();
}

function filtrarAgendamentos() {
  const termo = document.getElementById('filtro-busca').value.toLowerCase();
  const modalidade = document.getElementById('filtro-modalidade').value;
  const tipo = document.getElementById('filtro-tipo').value;
  const horario = document.getElementById('filtro-horario').value;
  const dia = document.getElementById('filtro-dia').value;

  const filtrados = todosAgendamentos.filter(item => {
    const nome = (item.nome || '').toLowerCase();
    const fone = (item.whatsapp || '').toLowerCase();
    const matchTermo = !termo || nome.includes(termo) || fone.includes(termo);

    const matchModalidade = !modalidade || (item.modalidade || '').toLowerCase() === modalidade.toLowerCase();
    
    const itemTipo = (item.tipo_aula || '').toLowerCase();
    const matchTipo = !tipo || itemTipo === tipo.toLowerCase();

    const matchHorario = !horario || (item.horario_preferido || '').toLowerCase() === horario.toLowerCase();

    const matchDia = !dia || (item.dia_preferido || '') === dia;

    return matchTermo && matchModalidade && matchTipo && matchHorario && matchDia;
  });

  document.getElementById('contador-total').textContent = todosAgendamentos.length;
  document.getElementById('contador-filtrados').textContent = filtrados.length;

  renderizarCards(filtrados);
}

function renderizarCards(dados) {
  const lista = document.getElementById('lista');
  if (!dados.length) {
    lista.innerHTML = `
      <div class="empty-state">
        <h3>Nenhum agendamento encontrado</h3>
        <p>Tente ajustar os filtros ou fazer um novo agendamento na página principal.</p>
      </div>
    `;
    return;
  }

  let html = '';
  for (let i = 0; i < dados.length; i++) {
    const item = dados[i];
    const nome = item.nome || 'Sem nome';
    const modalidade = item.modalidade || 'Geral';
    const tipoAula = (item.tipo_aula === 'particular' || item.tipo_aula === 'Particular') ? 'Particular' : 'Em Grupo';
    const whatsapp = item.whatsapp || '-';
    const foneLimpo = whatsapp.replace(/\D/g, '');
    const diaPreferido = item.dia_preferido || '-';
    const horarioPreferido = item.horario_preferido || '-';
    const mensagem = item.mensagem ? `<div class="mensagem-box">"${item.mensagem}"</div>` : '';
    const criadoEm = item.criado_em ? new Date(item.criado_em).toLocaleString('pt-BR') : '-';

    const msgWhats = encodeURIComponent(
      `Olá ${nome}! Aqui é da Academia Base Forte. Recebemos seu pedido de aula (${modalidade} - ${tipoAula}) para ${diaPreferido} (${horarioPreferido}). Podemos confirmar seu horário?`
    );

    let whatsBtn = '';
    if (foneLimpo) {
      whatsBtn = `<a class="btn-whats" href="https://wa.me/${foneLimpo}?text=${msgWhats}" target="_blank">
        <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
        Confirmar no WhatsApp
      </a>`;
    }

    html += `
      <div class="card">
        <div class="card-top">
          <span class="nome">${nome}</span>
          <div class="badge-wrap">
            <span class="badge">${modalidade}</span>
            <span class="badge-sub">${tipoAula}</span>
          </div>
        </div>
        <div class="info">
          <div><span>WhatsApp:</span> <strong>${whatsapp}</strong></div>
          <div><span>Dia preferido:</span> <strong>${diaPreferido}</strong></div>
          <div><span>Horário:</span> <strong>${horarioPreferido}</strong></div>
          <div><span>Enviado em:</span> <strong>${criadoEm}</strong></div>
        </div>
        ${mensagem}
        ${whatsBtn}
      </div>
    `;
  }
  lista.innerHTML = html;
}

verificarAutenticacao();

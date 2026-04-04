const SUPABASE_URL = 'https://gaavvugqlsjdcejgxsuh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdhYXZ2dWdxbHNqZGNlamd4c3VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NTgwMzQsImV4cCI6MjA4ODAzNDAzNH0.Py8q5txusWcSy1dmt0Qvr-LkUOKeZrg8A9jrcjFNJPg';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const ADMIN_STORAGE_KEY = "admin_autorizado";
const FILTER_STORAGE_KEY = "admin_filtro_lista";
let ultimoDados = [];
let carregando = false;

function getFiltro(){ return localStorage.getItem(FILTER_STORAGE_KEY) || 'todos'; }
function setFiltro(valor){ localStorage.setItem(FILTER_STORAGE_KEY, valor); carregar(); }

function exportarWhatsApp(){
  if(!ultimoDados.length){ alert('Nenhum dado para exportar'); return; }

  let totalPessoas = 0;
  let totalConfirmados = 0;
  let totalNao = 0;

  const confirmados = [];
  const ausentes = [];

  ultimoDados.forEach((item) => {
    const acomp = Number(item.acompanhantes || 0);
    const zap = item.whatsapp ? item.whatsapp : 'Sem WhatsApp';
    const recado = item.observacao && item.observacao.trim()
      ? item.observacao.trim()
      : 'Sem recado';

    if (item.status === 'sim') {
      totalConfirmados += 1;
      const acompValidado = isNaN(acomp) || acomp < 0 ? 0 : acomp;
      totalPessoas += 1 + acompValidado;
      confirmados.push({
        nome: item.name || 'Sem nome',
        acomp: acompValidado,
        pessoas: 1 + acompValidado,
        zap,
        recado
      });
    } else if (item.status === 'nao') {
      totalNao += 1;
      ausentes.push({
        nome: item.name || 'Sem nome',
        zap,
        recado
      });
    }
  });

  const linhasConfirmados = confirmados.length
    ? [
        'CONFIRMADOS',
        'Nome | Acomp. | Pessoas | WhatsApp | Recado',
        ...confirmados.map((c, idx) =>
          `${idx + 1}. ${c.nome} | ${c.acomp} | ${c.pessoas} | ${c.zap} | ${c.recado}`
        )
      ]
    : ['CONFIRMADOS', 'Nenhum convidado confirmado até o momento.'];

  const linhasAusentes = ausentes.length
    ? [
        'NÃO IRÃO',
        'Nome | WhatsApp | Recado',
        ...ausentes.map((a, idx) =>
          `${idx + 1}. ${a.nome} | ${a.zap} | ${a.recado}`
        )
      ]
    : ['NÃO IRÃO', 'Nenhum convidado informou que não irá.'];

  const texto = [
    'Relatório de Presenças - Chá de Bebê do Vítor',
    '',
    'Resumo geral',
    `- Total de respostas: ${ultimoDados.length}`,
    `- Confirmados: ${totalConfirmados}`,
    `- Não irão: ${totalNao}`,
    `- Pessoas esperadas (convidado + acompanhantes): ${totalPessoas}`,
    '',
    'Detalhamento por convidado',
    '',
    ...linhasConfirmados,
    '',
    ...linhasAusentes
  ].join('\n');

  const encoded = encodeURIComponent(texto);
  window.open(`https://wa.me/?text=${encoded}`, '_blank');
}

function alterarFiltro(valor) {
  setFiltro(valor);
  atualizarFiltroUI();
}

function atualizarFiltroUI() {
  const filtroAtual = getFiltro();
  const botoes = document.querySelectorAll('[data-filtro]');
  botoes.forEach(function(btn) {
    const ativo = btn.getAttribute('data-filtro') === filtroAtual;
    btn.classList.toggle('btn-admin-active', ativo);
  });
}

function baixarXLSX(){
  if(!ultimoDados.length){ alert('Nenhum dado para exportar'); return; }
  
  var totalPessoas = 0;
  var totalConfirmados = 0;
  var totalNao = 0;
  var totalRespostas = Array.isArray(ultimoDados) ? ultimoDados.length : 0;

  const rows = ultimoDados.map(function(item) {
    var acompNumero = Number(item.acompanhantes || 0);
    var acomp = isNaN(acompNumero) || acompNumero < 0 ? 0 : acompNumero;
    var vai = item.status === 'sim';
    var totalLinha = vai ? 1 + acomp : 0;
    if (vai) {
      totalConfirmados += 1;
      totalPessoas += totalLinha;
    } else if (item.status === 'nao') {
      totalNao += 1;
    }
    return {
      "Convidado": item.name || '',
      "Status": vai ? 'Confirmado' : 'Não poderá ir',
      "Acompanhantes": acomp,
      "Total Pessoas": totalLinha,
      "WhatsApp": item.whatsapp || '',
      "Recado": item.observacao || '-',
      "Data Registro": item.created_at ? new Date(item.created_at).toLocaleDateString('pt-BR') + ' ' + new Date(item.created_at).toLocaleTimeString('pt-BR') : ''
    };
  });

  rows.push({});
  rows.push({
    "Convidado": "Total de pessoas esperadas (geral)",
    "Status": "",
    "Acompanhantes": "",
    "Total Pessoas": totalPessoas,
    "WhatsApp": "",
    "Recado": "",
    "Data Registro": ""
  });

  var worksheet = window.XLSX.utils.json_to_sheet(rows);
  var wscols = [
    {wch: 30},
    {wch: 15},
    {wch: 18},
    {wch: 16},
    {wch: 20},
    {wch: 40},
    {wch: 20}
  ];
  worksheet['!cols'] = wscols;

  var workbook = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(workbook, worksheet, 'Lista');
  var dataAtual = new Date().toLocaleDateString('pt-BR').replace(/\//g, '-');
  window.XLSX.writeFile(workbook, "Lista-Convidados-" + dataAtual + ".xlsx", { bookType: 'xlsx', type: 'binary' });
}

function isAdmin() {
  const session = supabaseClient.auth.getSession();
  return session && sessionStorage.getItem(ADMIN_STORAGE_KEY) === '1';
}

async function entrarAdmin(){
  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminSenha').value;
  const adminStatus = document.getElementById('adminStatus');

  if (!email || !password) {
    adminStatus.innerText = '📧 Por favor, digite o e-mail e a senha.';
    return;
  }

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });

    if (error) {
      throw new Error(`Erro de autenticação: ${error.message}`);
    }

    if (data.user) {
      sessionStorage.setItem(ADMIN_STORAGE_KEY, '1');
      adminStatus.innerText = '✅ Acesso liberado!';
      document.getElementById('adminEmail').value = '';
      document.getElementById('adminSenha').value = '';
      atualizarAdminUI();
    } else {
      adminStatus.innerText = '❌ E-mail ou senha incorretos.';
    }
  } catch (error) {
    console.error('Falha no login:', error);
    adminStatus.innerText = '❌ Falha ao tentar fazer login. Verifique o console para mais detalhes.';
  }
}

async function sairAdmin() {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      console.error('Erro ao fazer logout:', error.message);
      alert('Não foi possível sair. Tente novamente.');
      return;
    }
    sessionStorage.removeItem(ADMIN_STORAGE_KEY);
    atualizarAdminUI();
  } catch (e) {
    console.error('Falha inesperada no logout:', e);
    alert('Ocorreu um erro inesperado ao tentar sair.');
  }
}

function atualizarAdminUI(){
  const adminArea = document.getElementById('adminArea');
  const adminBox = document.getElementById('adminBox');
  const adminStatus = document.getElementById('adminStatus');
  const liberado = isAdmin();
  adminArea.classList.toggle('is-hidden', !liberado);
  adminBox.classList.toggle('is-hidden', liberado);
  adminStatus.innerText = liberado ? '' : '🔒 Digite a senha para ver a lista detalhada.';
  carregar();
}

function selecionarPresenca(valor) {
  const btnSim = document.getElementById('btnSim');
  const btnNao = document.getElementById('btnNao');
  const form = document.getElementById('rsvpForm');
  const statusInput = document.getElementById('statusPresenca');
  const btnConfirmar = document.getElementById('btnConfirmar');
  const acompanhantesInput = document.getElementById('acompanhantes');
  const chipGroup = document.getElementById('acompChipGroupModal');
  form.classList.add('show');
  if (valor === 'sim') {
    btnSim.classList.add('active');
    btnNao.classList.remove('active');
    statusInput.value = 'sim';
    document.getElementById('grupoAcompanhantes').style.display = 'block';
    btnConfirmar.innerText = 'Confirmar Presença';
  } else {
    btnNao.classList.add('active');
    btnSim.classList.remove('active');
    statusInput.value = 'nao';
    document.getElementById('grupoAcompanhantes').style.display = 'none';
    if (acompanhantesInput) acompanhantesInput.value = '0';
    if (chipGroup) {
      chipGroup.querySelectorAll('.chip-acomp').forEach(b => b.classList.remove('active'));
    }
    atualizarResumoAcompanhantes();
    btnConfirmar.innerText = 'Avisar Família';
  }
}

function updateCountdown() {
  const eventDate = new Date('April 26, 2026 15:00:00').getTime();
  const now = new Date().getTime();
  const distance = eventDate - now;
  if(distance < 0){ document.getElementById('countdown').innerHTML = '<p style="font-size:2rem;color:var(--primary-dark);font-weight:700;">🎉 O grande dia chegou!</p>'; return; }
  const days = Math.floor(distance/(1000*60*60*24));
  const hours = Math.floor((distance % (1000*60*60*24))/(1000*60*60));
  const minutes = Math.floor((distance % (1000*60*60))/(1000*60));
  const seconds = Math.floor((distance % (1000*60))/1000);
  document.getElementById('days').innerText = String(days).padStart(2, '0');
  document.getElementById('hours').innerText = String(hours).padStart(2, '0');
  document.getElementById('minutes').innerText = String(minutes).padStart(2, '0');
  document.getElementById('seconds').innerText = String(seconds).padStart(2, '0');
}

async function carregar() {
  if(!isAdmin()) return;
  const lista = document.getElementById('lista');
  lista.innerHTML = '<tr><td colspan="6" style="text-align:center;">Carregando convidados...</td></tr>';
  try {
    let query = supabaseClient.from('guests').select('*').order('created_at', { ascending: false });
    const { data, error } = await query;
    if(error) throw error;
    ultimoDados = data;
    var totalPessoas = 0;
    var totalConfirmados = 0;
    var totalNao = 0;
    var totalRespostas = Array.isArray(data) ? data.length : 0;
    if (Array.isArray(data)) {
      data.forEach(function(item) {
        if (item.status === 'sim') {
          totalConfirmados += 1;
          var acomp = Number(item.acompanhantes || 0);
          if (isNaN(acomp) || acomp < 0) acomp = 0;
          totalPessoas += 1 + acomp;
        } else if (item.status === 'nao') {
          totalNao += 1;
        }
      });
    }
    var elPessoas = document.getElementById('total-pessoas');
    if (elPessoas) elPessoas.innerText = totalPessoas;
    var elConf = document.getElementById('total-confirmados');
    if (elConf) elConf.innerText = totalConfirmados;
    var elNao = document.getElementById('total-nao');
    if (elNao) elNao.innerText = totalNao;
    var elRespostas = document.getElementById('total-respostas');
    if (elRespostas) elRespostas.innerText = totalRespostas;
    var percConf = totalRespostas ? Math.round((totalConfirmados / totalRespostas) * 100) : 0;
    var percNao = totalRespostas ? Math.round((totalNao / totalRespostas) * 100) : 0;
    var elConfPerc = document.getElementById('total-confirmados-percent');
    if (elConfPerc) elConfPerc.innerText = totalRespostas ? percConf + '%' : '0%';
    var elNaoPerc = document.getElementById('total-nao-percent');
    if (elNaoPerc) elNaoPerc.innerText = totalRespostas ? percNao + '%' : '0%';
    atualizarFiltroUI();
    var filtroAtual = getFiltro();
    var dadosFiltrados = data;
    if (filtroAtual === 'confirmados') {
      dadosFiltrados = data.filter(function(item) { return item.status === 'sim'; });
    } else if (filtroAtual === 'nao') {
      dadosFiltrados = data.filter(function(item) { return item.status === 'nao'; });
    }
    lista.innerHTML = '';
    dadosFiltrados.forEach(function(item) {
      const tr = document.createElement('tr');
      const statusClass = item.status === 'sim' ? 'status-sim' : 'status-nao';
      const statusText = item.status === 'sim' ? 'Vai' : 'Não vai';
      tr.className = item.status === 'sim' ? 'row-sim' : 'row-nao';
      tr.innerHTML = `
        <td data-label="Convidado" style="font-weight:600;">${item.name}</td>
        <td data-label="Presença"><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td data-label="Acomp." class="col-acomp">${item.acompanhantes || 0}</td>
        <td data-label="WhatsApp">${item.whatsapp || 'N/A'}</td>
        <td data-label="Recado" class="col-recado" style="font-size:0.85rem; max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer;" title="${item.observacao || 'Sem recado'}">
          ${item.observacao || 'Sem recado'}
        </td>
      `;
      const recadoCell = tr.querySelector('.col-recado');
      if (recadoCell) {
        recadoCell.addEventListener('click', function() {
          const nome = item.name || 'Convidado';
          const recado = item.observacao || 'Sem recado';
          abrirModalRecado(nome, recado);
        });
      }
      lista.appendChild(tr);
    });
  } catch (e) { console.error(e); lista.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Erro ao carregar lista.</td></tr>'; }
}

function abrirModalRecado(nome, recado) {
  const modal = document.getElementById('modalRecado');
  if (!modal) return;
  const titulo = document.getElementById('modalRecadoNome');
  const texto = document.getElementById('modalRecadoTexto');
  if (titulo) titulo.innerText = nome || 'Recado do convidado';
  if (texto) texto.innerText = recado || '-';
  modal.classList.add('open');
}

function fecharModalRecado() {
  const modal = document.getElementById('modalRecado');
  if (!modal) return;
  modal.classList.remove('open');
}

async function confirmar() {
  if(carregando) return;
  const nome = document.getElementById('nome').value.trim();
  const status = document.getElementById('statusPresenca').value;
  const whatsappInput = document.getElementById('whatsapp');
  const acompanhantesInput = document.getElementById('acompanhantes');
  const mensagemEl = document.getElementById('mensagem');
  mensagemEl.classList.remove('show');
  mensagemEl.innerHTML = '';

  if(!nome || !status) {
    mensagemEl.innerHTML = '<span class="text-red-500">Por favor, informe seu nome e escolha se poderá ou não comparecer.</span>';
    mensagemEl.classList.add('show');
    return;
  }

  if (nome.length < 3) {
    mensagemEl.innerHTML = '<span class="text-red-500">O nome deve ter pelo menos 3 caracteres.</span>';
    mensagemEl.classList.add('show');
    return;
  }

  if (status === 'sim' && !acompanhantesInput.value) {
    mensagemEl.innerHTML = '<span class="text-red-500">Informe quantas pessoas irão com você.</span>';
    mensagemEl.classList.add('show');
    return;
  }

  var whatsappValor = whatsappInput.value.trim();
  var whatsappNumeros = whatsappValor.replace(/\D/g, '');
  if (whatsappValor && whatsappNumeros.length < 10) {
    mensagemEl.innerHTML = '<span class="text-red-500">Digite um WhatsApp válido (com DDD).</span>';
    mensagemEl.classList.add('show');
    return;
  }

  try {
    const { data: existente, error: erroBusca } = await supabaseClient
      .from('guests')
      .select('id')
      .eq('name', nome)
      .limit(1);
    if (erroBusca) throw erroBusca;
    if (existente && existente.length > 0) {
      mensagemEl.innerHTML = '<span class="text-orange-500">Este nome já possui uma resposta registrada. Se precisar alterar algo, fale com a família.</span>';
      mensagemEl.classList.add('show');
      return;
    }
  } catch (e) {
    console.error(e);
  }

  carregando = true;
  const btn = document.getElementById('btnConfirmar');
  btn.disabled = true;
  btn.innerText = 'Enviando...';
  try {
    const { error } = await supabaseClient.from('guests').insert([{
      name: nome,
      whatsapp: whatsappValor || null,
      status: status,
      whatsapp_enviado: false,
      acompanhantes: status === 'sim' ? acompanhantesInput.value : 0,
      observacao: document.getElementById('observacao').value
    }]);
    if(error) throw error;
    if (status === 'sim') {
      mensagemEl.innerHTML = '<span class="text-green-600">✅ Presença confirmada com sucesso! Será uma alegria ter você com a gente 💙</span>';
    } else {
      mensagemEl.innerHTML = '<span class="text-orange-500">🙏 Muito obrigado por nos avisar. Vamos sentir sua falta nesse dia especial 💙</span>';
    }
    mensagemEl.classList.add('show');
    document.getElementById('rsvpForm').reset();
    document.getElementById('statusPresenca').value = '';
    document.getElementById('grupoAcompanhantes').style.display = 'none';
    btn.innerText = 'Confirmar Presença';
  } catch (e) {
    console.error(e);
    alert('Erro ao enviar. Tente novamente.');
    btn.disabled = false;
    btn.innerText = status === 'sim' ? 'Confirmar Presença' : 'Avisar Família';
  }
  finally { carregando = false; btn.disabled = false; }
}

setInterval(updateCountdown, 1000);
updateCountdown();
atualizarAdminUI();
initAcompanhantesChips();
initRecadoModal();

function initScrollReveal() {
  const elementos = document.querySelectorAll('.reveal-on-scroll');
  if (!elementos.length) return;
  if (!('IntersectionObserver' in window)) {
    elementos.forEach(el => el.classList.add('in-view'));
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });
  elementos.forEach(el => observer.observe(el));
}

initScrollReveal();

const heroImg = document.querySelector('.hero-image');
if (heroImg) {
  if (heroImg.complete) {
    heroImg.classList.add('loaded');
  } else {
    heroImg.addEventListener('load', function() {
      heroImg.classList.add('loaded');
    });
  }
}

var whatsappCampo = document.getElementById('whatsapp');
if (whatsappCampo) {
  whatsappCampo.addEventListener('input', function() {
    var numeros = this.value.replace(/\D/g, '').slice(0, 11);
    if (!numeros) {
      this.value = '';
      return;
    }
    if (numeros.length <= 2) {
      this.value = '(' + numeros;
    } else if (numeros.length <= 6) {
      this.value = '(' + numeros.slice(0, 2) + ') ' + numeros.slice(2);
    } else if (numeros.length <= 10) {
      this.value = '(' + numeros.slice(0, 2) + ') ' + numeros.slice(2, 6) + '-' + numeros.slice(6);
    } else {
      this.value = '(' + numeros.slice(0, 2) + ') ' + numeros.slice(2, 7) + '-' + numeros.slice(7);
    }
  });
}

function abrirModalAcompanhantes() {
  const modal = document.getElementById('modalAcompanhantes');
  if (!modal) return;
  modal.classList.add('open');
}

function fecharModalAcompanhantes() {
  const modal = document.getElementById('modalAcompanhantes');
  if (!modal) return;
  modal.classList.remove('open');
}

function atualizarResumoAcompanhantes() {
  const hiddenInput = document.getElementById('acompanhantes');
  const summary = document.getElementById('acompSummaryText');
  if (!hiddenInput || !summary) return;
  const value = hiddenInput.value;
  if (value === '') {
    summary.innerText = 'Clique para escolher com quem você vai';
  } else {
    const textos = {
      '0': 'Vou sozinho(a)',
      '1': 'Vou com 1 pessoa',
      '2': 'Vou com 2 pessoas',
      '3': 'Vou com 3 pessoas'
    };
    const base = textos[value];
    summary.innerText = base ? `Já selecionado: ${base}` : 'Clique para escolher com quem você vai';
  }
}

function initAcompanhantesChips() {
  const group = document.getElementById('acompChipGroupModal');
  const hiddenInput = document.getElementById('acompanhantes');
  if (!group || !hiddenInput) return;
  group.querySelectorAll('.chip-acomp').forEach(btn => {
    btn.addEventListener('click', function() {
      group.querySelectorAll('.chip-acomp').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      hiddenInput.value = this.getAttribute('data-value');
      atualizarResumoAcompanhantes();
      fecharModalAcompanhantes();
    });
  });
  const modal = document.getElementById('modalAcompanhantes');
  if (modal) {
    modal.addEventListener('click', function(e) {
      if (e.target === modal) {
        fecharModalAcompanhantes();
      }
    });
  }
  atualizarResumoAcompanhantes();
}

function initRecadoModal() {
  const modal = document.getElementById('modalRecado');
  const botaoFechar = document.getElementById('fecharModalRecadoBtn');
  if (botaoFechar) {
    botaoFechar.addEventListener('click', fecharModalRecado);
  }
  if (modal) {
    modal.addEventListener('click', function(e) {
      if (e.target === modal) {
        fecharModalRecado();
      }
    });
  }
}

document.querySelectorAll('input, select, textarea').forEach(function(el) {
  el.addEventListener('focus', function() {
    if (el.parentElement && el.parentElement.classList.contains('form-group')) {
      el.parentElement.style.transform = 'scale(1.02)';
    }
  });
  el.addEventListener('blur', function() {
    if (el.parentElement && el.parentElement.classList.contains('form-group')) {
      el.parentElement.style.transform = 'scale(1)';
    }
  });
});

if (window.location.hash === '#confirmar') {
  try {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch (e) {}
  window.scrollTo(0, 0);
}

window.selecionarPresenca = selecionarPresenca;
window.abrirModalAcompanhantes = abrirModalAcompanhantes;
window.fecharModalAcompanhantes = fecharModalAcompanhantes;
window.confirmar = confirmar;
window.entrarAdmin = entrarAdmin;
window.sairAdmin = sairAdmin;
window.exportarWhatsApp = exportarWhatsApp;
window.baixarXLSX = baixarXLSX;
window.alterarFiltro = alterarFiltro;

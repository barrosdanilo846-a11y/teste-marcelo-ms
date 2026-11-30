document.getElementById('formulario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(e.target);
  const data = Object.fromEntries(formData.entries());

  const response = await fetch('/api/agendamentos', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (response.ok) {
    alert('Agendamento salvo com sucesso!');
    // Aqui você pode adicionar lógica para atualizar a lista de agendamentos, se necessário
  } else {
    alert('Erro ao salvar agendamento.');
  }
});
const STORAGE_KEYS = {
  draft: 'baseForte.bookingDraft',
  requests: 'baseForte.bookingRequests',
  classType: 'baseForte.classType'
};

const bookingTabs = document.querySelectorAll('.booking-tab');
const classTypeInput = document.querySelector('#class-type');
const classDetails = document.querySelector('#class-details');
const detailsLabel = document.querySelector('.details-label');
const bookingForm = document.querySelector('#booking-form');
const formFeedback = document.querySelector('#form-feedback');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function selectClassType(type) {
  bookingTabs.forEach((tab) => {
    const isActive = tab.dataset.type === type;
    tab.classList.toggle('is-active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
    tab.setAttribute('tabindex', isActive ? '0' : '-1');
  });
  classTypeInput.value = type;
  detailsLabel.textContent = type === 'grupo' ? 'AULA EM GRUPO' : 'AULA PARTICULAR';
  classDetails.setAttribute('aria-labelledby', type === 'grupo' ? 'tab-grupo' : 'tab-particular');
}

function saveDraft() {
  const draft = Object.fromEntries(new FormData(bookingForm).entries());
  writeStorage(STORAGE_KEYS.draft, draft);
}

const savedDraft = readStorage(STORAGE_KEYS.draft, {});
Object.entries(savedDraft).forEach(([name, value]) => {
  const field = bookingForm.elements.namedItem(name);
  if (field && name !== 'classType') field.value = value;
});

const savedClassType = savedDraft.classType || readStorage(STORAGE_KEYS.classType, 'grupo');
selectClassType(savedClassType === 'particular' ? 'particular' : 'grupo');

bookingTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    selectClassType(tab.dataset.type);
    writeStorage(STORAGE_KEYS.classType, tab.dataset.type);
    saveDraft();
    formFeedback.textContent = '';
  });
});

bookingForm.addEventListener('input', saveDraft);
bookingForm.addEventListener('change', saveDraft);

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;

  const request = {
    ...Object.fromEntries(new FormData(bookingForm).entries()),
    createdAt: new Date().toISOString()
  };
  const requests = readStorage(STORAGE_KEYS.requests, []);
  if (!writeStorage(STORAGE_KEYS.requests, [...requests, request])) {
    formFeedback.textContent = 'Não foi possível salvar. Verifique o espaço disponível no navegador e tente novamente.';
    return;
  }

  localStorage.removeItem(STORAGE_KEYS.draft);
  const classType = request.classType === 'grupo' ? 'em grupo' : 'particular';
  formFeedback.textContent = `Pedido de aula ${classType} salvo neste dispositivo. Para a equipe receber, configure o envio pelo WhatsApp ou servidor.`;
  bookingForm.reset();
  classTypeInput.value = request.classType;
  saveDraft();
});

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  mainNav.classList.toggle('is-open', isOpen);
});

mainNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Abrir menu');
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();
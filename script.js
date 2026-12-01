const SUPABASE_URL = 'https://supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ0d2d4b2lmcGt2cHV1Y3RuZWRnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNDc0NjEsImV4cCI6MjExMTcyMzQ2MX0.Axzzm7NwlnP8LiIFUIv36-MGp_biUfjj8mYHn_kkm6o';


const STORAGE_KEYS = {
  draft: 'baseForte.bookingDraft',
  requests: 'baseForte.bookingRequests',
  classType: 'baseForte.classType'
};


const bookingTabs = document.querySelectorAll('.booking-tab');
const classTypeInput = document.querySelector('#class-type');
const classTypeSelect = document.querySelector('#class-type-select');
const classDetails = document.querySelector('#class-details');
const detailsLabel = document.querySelector('.details-label');
const bookingForm = document.querySelector('#booking-form');
const formFeedback = document.querySelector('#form-feedback');
const successBanner = document.querySelector('#success-banner');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');

// Verificar se URL possui ?agendado=ok
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('agendado') === 'ok') {
  if (successBanner) {
    successBanner.style.display = 'flex';
  }
  // Scroll até a seção de agendamento
  const agendarSec = document.querySelector('#agendar');
  if (agendarSec) {
    agendarSec.scrollIntoView({ behavior: 'smooth' });
  }
}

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
  if (classTypeInput) classTypeInput.value = type;
  if (classTypeSelect) classTypeSelect.value = type;
  if (detailsLabel) detailsLabel.textContent = type === 'grupo' ? 'AULA EM GRUPO' : 'AULA PARTICULAR (PRIVADA)';
  if (classDetails) classDetails.setAttribute('aria-labelledby', type === 'grupo' ? 'tab-grupo' : 'tab-particular');
}

function saveDraft() {
  const draft = Object.fromEntries(new FormData(bookingForm).entries());
  writeStorage(STORAGE_KEYS.draft, draft);
}

const savedDraft = readStorage(STORAGE_KEYS.draft, {});
Object.entries(savedDraft).forEach(([name, value]) => {
  const field = bookingForm.elements.namedItem(name);
  if (field && name !== 'classType' && name !== 'classTypeSelect') field.value = value;
});

const savedClassType = savedDraft.classType || savedDraft.classTypeSelect || readStorage(STORAGE_KEYS.classType, 'grupo');
selectClassType(savedClassType === 'particular' ? 'particular' : 'grupo');

bookingTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    selectClassType(tab.dataset.type);
    writeStorage(STORAGE_KEYS.classType, tab.dataset.type);
    saveDraft();
    if (formFeedback) formFeedback.textContent = '';
  });
});

if (classTypeSelect) {
  classTypeSelect.addEventListener('change', () => {
    selectClassType(classTypeSelect.value);
    writeStorage(STORAGE_KEYS.classType, classTypeSelect.value);
    saveDraft();
  });
}

bookingForm.addEventListener('input', saveDraft);
bookingForm.addEventListener('change', saveDraft);

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!bookingForm.reportValidity()) return;

  const formData = new FormData(bookingForm);
  const request = {
    tipo_aula: formData.get('classTypeSelect') || formData.get('classType') || 'grupo',
    nome: formData.get('name') || '',
    whatsapp: formData.get('phone') || '',
    modalidade: formData.get('modality') || '',
    dia_preferido: formData.get('preferredDay') || '',
    horario_preferido: formData.get('preferredTime') || '',
    mensagem: formData.get('message') || '',
    criado_em: new Date().toISOString()
  };

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/agendamentos`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_PUBLISHABLE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_PUBLISHABLE_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(request)
    });

    if (res.ok) {
      if (successBanner) successBanner.style.display = 'flex';
      if (formFeedback) formFeedback.textContent = '';
      localStorage.removeItem(STORAGE_KEYS.draft);
      bookingForm.reset();
      selectClassType('grupo');
      window.scrollTo({ top: document.querySelector('#agendar').offsetTop - 20, behavior: 'smooth' });
    } else {
      const errText = await res.text().catch(() => '');
      if (formFeedback) formFeedback.textContent = 'Erro ao enviar agendamento: ' + (errText || res.statusText);
    }
  } catch (err) {
    if (formFeedback) formFeedback.textContent = 'Erro de conexão com o servidor: ' + err.message;
  }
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

const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector(".nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  }
});

const authDialog = document.querySelector("#auth-dialog");
const accountDialog = document.querySelector("#account-dialog");
const appointmentDialog = document.querySelector("#appointment-dialog");
const authMessage = document.querySelector("#auth-message");
const appointmentMessage = document.querySelector("#appointment-message");
const config = window.SUPABASE_CONFIG || {};
const hasSupabaseConfig =
  config.url &&
  config.anonKey &&
  !config.url.startsWith("YOUR_") &&
  !config.url.includes("VOTRE");

const supabaseClient =
  hasSupabaseConfig && window.supabase
    ? window.supabase.createClient(config.url, config.anonKey)
    : null;

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("error", isError);
}

function requireConfiguration() {
  if (supabaseClient) return true;
  authDialog.showModal();
  showMessage(
    authMessage,
    "Configuration Supabase manquante. Consultez SUPABASE_SETUP.md.",
    true
  );
  return false;
}

document.querySelector("#open-account").addEventListener("click", async () => {
  if (!requireConfiguration()) return;
  const { data } = await supabaseClient.auth.getSession();
  if (data.session) {
    await openAccount();
  } else {
    authDialog.showModal();
  }
});

document.querySelector("#appointment-button").addEventListener("click", async () => {
  if (!requireConfiguration()) return;
  const { data } = await supabaseClient.auth.getSession();
  if (data.session) {
    appointmentDialog.showModal();
  } else {
    authDialog.showModal();
  }
});

document.querySelector("#new-appointment").addEventListener("click", () => {
  appointmentDialog.showModal();
});

document.querySelectorAll("[data-close-auth]").forEach((button) => {
  button.addEventListener("click", () => authDialog.close());
});
document.querySelectorAll("[data-close-account]").forEach((button) => {
  button.addEventListener("click", () => accountDialog.close());
});
document.querySelectorAll("[data-close-appointment]").forEach((button) => {
  button.addEventListener("click", () => appointmentDialog.close());
});

document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("[data-auth-tab]").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    const isLogin = tab.dataset.authTab === "login";
    document.querySelector("#login-form").hidden = !isLogin;
    document.querySelector("#register-form").hidden = isLogin;
    showMessage(authMessage, "");
  });
});

document.querySelectorAll("[data-account-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-account-view]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const view = button.dataset.accountView;
    document.querySelectorAll("[data-account-section]").forEach((section) => {
      section.hidden = section.dataset.accountSection !== view;
    });
  });
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  submitButton.disabled = true;
  const form = new FormData(event.currentTarget);

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: form.get("email"),
    password: form.get("password")
  });

  submitButton.disabled = false;
  if (error) {
    showMessage(authMessage, error.message, true);
    return;
  }

  authDialog.close();
  await openAccount();
});

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  submitButton.disabled = true;
  const form = new FormData(event.currentTarget);

  const { data, error } = await supabaseClient.auth.signUp({
    email: form.get("email"),
    password: form.get("password"),
    options: {
      data: {
        full_name: form.get("fullName"),
        phone: form.get("phone")
      }
    }
  });

  if (!error && data.user) {
    await supabaseClient.from("profiles").upsert({
      id: data.user.id,
      full_name: form.get("fullName"),
      phone: form.get("phone")
    });
  }

  submitButton.disabled = false;
  if (error) {
    showMessage(authMessage, error.message, true);
  } else if (data.session) {
    authDialog.close();
    await openAccount();
  } else {
    showMessage(authMessage, "Compte créé. Vérifiez votre email pour confirmer votre inscription.");
  }
});

document.querySelector("#profile-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  submitButton.disabled = true;
  const form = new FormData(event.currentTarget);
  const { data } = await supabaseClient.auth.getSession();

  const { error } = await supabaseClient.from("profiles").upsert({
    id: data.session.user.id,
    full_name: form.get("full_name"),
    phone: form.get("phone"),
    birth_date: form.get("birth_date") || null,
    address: form.get("address") || null
  });

  submitButton.disabled = false;
  showMessage(
    document.querySelector("#profile-message"),
    error ? error.message : "Informations enregistrées.",
    Boolean(error)
  );
});

document.querySelector("#appointment-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitButton = event.currentTarget.querySelector("button");
  submitButton.disabled = true;
  const form = new FormData(event.currentTarget);
  const { data } = await supabaseClient.auth.getSession();

  const { error } = await supabaseClient.from("appointments").insert({
    patient_id: data.session.user.id,
    service: form.get("service"),
    appointment_date: form.get("appointment_date"),
    notes: form.get("notes") || null,
    status: "pending"
  });

  submitButton.disabled = false;
  if (error) {
    showMessage(appointmentMessage, error.message, true);
  } else {
    showMessage(appointmentMessage, "Votre demande a été enregistrée.");
    event.currentTarget.reset();
    await loadAppointments();
  }
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  accountDialog.close();
});

async function openAccount() {
  const { data } = await supabaseClient.auth.getSession();
  if (!data.session) {
    authDialog.showModal();
    return;
  }

  const userId = data.session.user.id;
  const { data: profile } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  const fullName =
    profile?.full_name ||
    data.session.user.user_metadata?.full_name ||
    data.session.user.email;
  document.querySelector("#patient-name").textContent = fullName;

  const profileForm = document.querySelector("#profile-form");
  profileForm.elements.full_name.value = fullName;
  profileForm.elements.phone.value =
    profile?.phone || data.session.user.user_metadata?.phone || "";
  profileForm.elements.birth_date.value = profile?.birth_date || "";
  profileForm.elements.address.value = profile?.address || "";

  await loadAppointments();
  accountDialog.showModal();
}

async function loadAppointments() {
  const list = document.querySelector("#appointments-list");
  const { data, error } = await supabaseClient
    .from("appointments")
    .select("*")
    .order("appointment_date", { ascending: true });

  if (error) {
    list.innerHTML = `<div class="empty-state">${error.message}</div>`;
    return;
  }

  if (!data.length) {
    list.innerHTML = `<div class="empty-state">Vous n’avez aucun rendez-vous pour le moment.</div>`;
    return;
  }

  list.innerHTML = data.map((appointment) => {
    const date = new Date(appointment.appointment_date);
    const day = date.toLocaleDateString("fr-FR", { day: "2-digit" });
    const month = date.toLocaleDateString("fr-FR", { month: "short" });
    const time = date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    const canCancel = appointment.status === "pending";

    return `
      <article class="appointment-card">
        <div class="appointment-date"><strong>${day}</strong><small>${month}</small></div>
        <div>
          <h4>${escapeHtml(appointment.service)}</h4>
          <p>${time} · ${escapeHtml(appointment.status)}</p>
        </div>
        ${canCancel ? `<button class="cancel-appointment" type="button" data-cancel-id="${appointment.id}">Annuler</button>` : ""}
      </article>
    `;
  }).join("");

  list.querySelectorAll("[data-cancel-id]").forEach((button) => {
    button.addEventListener("click", () => cancelAppointment(button.dataset.cancelId));
  });
}

async function cancelAppointment(id) {
  const { error } = await supabaseClient
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", id);

  if (!error) await loadAppointments();
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value || "";
  return element.innerHTML;
}

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT" && accountDialog.open) accountDialog.close();
  });

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.querySelector("#appointment-form [name=appointment_date]").min =
    now.toISOString().slice(0, 16);
}

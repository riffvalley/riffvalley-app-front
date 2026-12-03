import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { useAuthStore } from '@/modules/identity/auth';
import { clearPrivateQueryCache, installQuery } from '@/app/queryClient';
import { observePrivateQueryCache } from '@/app/privateQueryCache';
import { configureApiAuth } from '@services/api/api';
import { applyEnvironmentBranding } from '@/app/environmentBranding';
import {
  subscribeToRemoteAuthLogin,
  subscribeToRemoteAuthPermissionsChanged,
  subscribeToRemoteAuthLogout,
} from '@/modules/identity/auth';

// VueSweetalert2
import VueSweetalert2 from 'vue-sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

// VueDatePicker
import VueDatePicker from '@vuepic/vue-datepicker';
import '@vuepic/vue-datepicker/dist/main.css';

// Circle flags
import CircleFlags from "vue-circle-flags";
import "vue-circle-flags/dist/vue-circle-flags.css";


// FontAwesome
import { library } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import { faBookmark, faHeart, faPen, faTrash, faCloudArrowUp, faShareNodes, faCircleChevronDown } from '@fortawesome/free-solid-svg-icons';

// Agregar iconos a la librería de FontAwesome
library.add(faBookmark, faHeart, faPen, faTrash, faCloudArrowUp, faShareNodes, faCircleChevronDown);

import './index.css';      // Tailwind
import './style.css';      // su CSS global
import '@fontsource-variable/inter'; // Inter autoalojada (fuente principal de la app)
import './assets/fonts.css'; // fuentes

// En la beta: favicon negro y título «Riff Valley app Beta» en la pestaña del navegador.
applyEnvironmentBranding(document, import.meta.env.VITE_APP_ENV);

const app = createApp(App);
const pinia = createPinia();

// Circle flags
app.use(CircleFlags);
app.use(pinia);
installQuery(app);
app.use(VueSweetalert2);

const authStore = useAuthStore(pinia);
observePrivateQueryCache(authStore);
configureApiAuth({
  getSession: () => ({
    token: authStore.token,
    isAuthenticated: authStore.isAuthenticated,
    sessionMode: authStore.sessionMode,
    generation: authStore.authSessionGeneration,
  }),
  renewSession: (generation) => authStore.renewSession(generation),
  clearSessionLocally: () => authStore.clearSessionLocally(),
  logout: () => authStore.logout(),
  redirectToLogin: () => router.currentRoute.value.name === 'Login'
    ? Promise.resolve()
    : router.push({ name: 'Login' }),
});

subscribeToRemoteAuthLogout(() => {
  authStore.clearSessionLocally();
  if (router.currentRoute.value.meta.requiresAuth) {
    void router.replace({ name: 'Login' });
  }
});

subscribeToRemoteAuthLogin(() => {
  const protectedRoute = router.currentRoute.value.meta.requiresAuth;
  void authStore.restoreAfterRemoteLogin();
  if (protectedRoute) void router.replace({ name: 'Login' });
});

subscribeToRemoteAuthPermissionsChanged(() => {
  // Remove data before checking this tab's own session; the event carries no role or profile data.
  clearPrivateQueryCache();
  void authStore.renewSession().then((result) => {
    if (result === "unauthenticated" && router.currentRoute.value.meta.requiresAuth) {
      void router.replace({ name: "Login" });
    }
  }).catch(() => undefined);
});

// Auth callbacks and Pinia are ready before Vue Router starts its initial navigation.
app.use(router);

// Registrar componentes globales
app.component('VueDatePicker', VueDatePicker);
app.component('font-awesome-icon', FontAwesomeIcon);

app.mount('#app');

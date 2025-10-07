import { defineStore, getActivePinia } from "pinia";
import router from "@/addons/router";
import VueJwtDecode from "vue-jwt-decode";
import api from "@/plugins/api.ts";

import {auth, setHeader} from "@/plugins/setupInterceptor.ts";

export const securityStore = defineStore("security", {
  state: () => ({
    jwt: null,
    user: {}
  }),
  getters: {
    getJwt: state => { return state.jwt; },
    getUser: state => { return state.user }
  },
  actions: {
    verifyJwt(next?: any) {
      if (this.getJwt) {
        let decodedJwt = VueJwtDecode.decode(this.getJwt);
        let tiempo = decodedJwt.exp - Math.round(Date.now() / 1000);
        setHeader( decodedJwt.sub );
        if ( tiempo < 0) {
          this.limpiarStores();
          // applicationStore().reportMessageError("La sesión ha expirado.");
        }
      } else {
        this.jwt = null;
        router.push({ name: "Login" });
      }
    },
    login ( cred: { username: string, password: string } ) {
      api.post("/login", { nombreUsuario: cred.username, password: cred.password } )
        .then( response => {
          auth(response.headers.authorization);
          this.decodificarToken( response.headers.authorization );
          router.push("Home");
        }).finally( () => {});
    },
    logout () {
      api.post("/logout" ).then( () => this.limpiarStores() );
    },
    decodificarToken (token: string) {
      this.jwt = token;
      this.user = JSON.stringify( VueJwtDecode.decode( this.getJwt).usuario );
    },
    limpiarStores( ) {
      const stores = Object.keys( getActivePinia().state.value );
      stores.forEach( store => {
        this.limpiarStore( store );
      });
      router.push({ name: "Login" });
      window.location.reload();
    },
    limpiarStore ( store: string ) {
      getActivePinia()._s.get(store).$reset(store);
    }
  },
  persist: true
})
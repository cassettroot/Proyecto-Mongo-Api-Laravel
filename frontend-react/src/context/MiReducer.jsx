import type from './type';

const MiReducer = (state = {}, action) => {
  switch (action.type) {
    case type.login: {
      return {
        logged: true,
        usuario: action.payload.usuario,
        token: action.payload.token || null,
      };
    }
    case type.logout: {
      return {
        logged: false,
        usuario: null,
        token: null,
      };
    }
    default: {
      return state;
    }
  }
};

export default MiReducer;

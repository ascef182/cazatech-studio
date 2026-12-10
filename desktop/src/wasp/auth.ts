// Sem contas no app de desktop: existe uma única pessoa, a dona do computador.
export type AuthUser = { id: string; identities: Record<string, { id: string } | null> };

export const USUARIO: AuthUser = { id: "local", identities: { local: { id: "CazaTech Studio" } } };
export const useAuth = () => ({ data: USUARIO, isLoading: false });
export const logout = async () => {};

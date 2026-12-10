// Tudo fica só neste computador, então a pessoa precisa de um jeito de guardar e trazer de volta.
import { imagemSchema, marcaSchema, novoCarrosselSchema } from "../../app/src/studio/esquemas";
import { banco, clienteDeConsultas } from "./wasp/operations";

const FORMATO = "cazatech-studio-backup";
const VERSAO = 1;
const LOJAS = ["marcas", "carrosseis", "imagens"] as const;
const DATAS = ["createdAt", "updatedAt", "date"];

type Registro = Record<string, unknown>;
type Backup = { formato: string; versao: number; criadoEm: string } & Record<(typeof LOJAS)[number], Registro[]>;

export async function gerarBackup(): Promise<Blob> {
  const db = await banco();
  const dados = Object.fromEntries(await Promise.all(LOJAS.map(async (l) => [l, await db.getAll(l)])));
  const backup = { formato: FORMATO, versao: VERSAO, criadoEm: new Date().toISOString(), ...dados };
  return new Blob([JSON.stringify(backup)], { type: "application/json" });
}

const dia = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : null);
const sem = (r: Registro, ...campos: string[]) => Object.fromEntries(Object.entries(r).filter(([k]) => !campos.includes(k)));

// Cada item passa pelas mesmas regras que valem para o que a pessoa cria no app.
const VALIDO: Record<(typeof LOJAS)[number], (r: Registro) => boolean> = {
  marcas: (r) => marcaSchema.safeParse(sem(r, "id", "userId", "createdAt", "updatedAt")).success,
  carrosseis: (r) => novoCarrosselSchema.safeParse({ ...sem(r, "id", "userId", "createdAt", "updatedAt"), date: dia(r.date) }).success,
  imagens: (r) => imagemSchema.safeParse({ kind: r.kind, dataUrl: r.dataUrl }).success,
};

const reviverDatas = (r: Registro) =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => [k, DATAS.includes(k) && typeof v === "string" ? new Date(v) : v]));

/** Junta o backup ao que já existe: itens com o mesmo id são substituídos pela versão do arquivo. */
export async function restaurarBackup(arquivo: Blob): Promise<{ restaurados: number; ignorados: number }> {
  let backup: Backup;
  try {
    backup = JSON.parse(await arquivo.text());
  } catch {
    throw new Error("Este arquivo não é um backup do CazaTech Studio.");
  }
  if (backup?.formato !== FORMATO || typeof backup.versao !== "number") throw new Error("Este arquivo não é um backup do CazaTech Studio.");
  if (backup.versao > VERSAO) throw new Error("Este backup veio de uma versão mais nova. Atualize o app.");
  const listas = LOJAS.map((l) => (Array.isArray(backup[l]) ? backup[l] : []));
  if (listas.flat().some((r) => typeof r?.id !== "string")) throw new Error("O backup está incompleto ou corrompido.");

  const db = await banco();
  const tx = db.transaction([...LOJAS], "readwrite");
  let restaurados = 0;
  let ignorados = 0;
  for (const [i, loja] of LOJAS.entries()) {
    for (const r of listas[i]) {
      if (!VALIDO[loja](r)) {
        ignorados++;
        continue;
      }
      await tx.objectStore(loja).put({ ...reviverDatas(r), userId: "local" } as never);
      restaurados++;
    }
  }
  await tx.done;
  await clienteDeConsultas.invalidateQueries();
  return { restaurados, ignorados };
}

// No desktop a tela "Conta" vira "Sobre": backup dos dados, versão e licenças.
import { useState } from "react";
import { Pagina } from "../../app/src/client/pecas";
import { abrirDoComputador, salvarNoComputador } from "./arquivos";
import { gerarBackup, restaurarBackup } from "./backup";

const VERSAO = __VERSAO__;

export function SobrePage() {
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function executar(fn: () => Promise<string | null>) {
    setOcupado(true);
    setAviso(null);
    try {
      const texto = await fn();
      if (texto) setAviso({ tipo: "ok", texto });
    } catch (e) {
      setAviso({ tipo: "erro", texto: e instanceof Error ? e.message : "Algo deu errado." });
    } finally {
      setOcupado(false);
    }
  }

  const exportar = () =>
    executar(async () => {
      const hoje = new Date().toISOString().slice(0, 10);
      await salvarNoComputador(await gerarBackup(), `backup-cazatech-${hoje}.cazatech`);
      return null;
    });

  const importar = () =>
    executar(async () => {
      const arquivo = await abrirDoComputador(["cazatech", "json"]);
      if (!arquivo) return null;
      const { restaurados, ignorados } = await restaurarBackup(arquivo);
      return `Backup restaurado: ${restaurados} itens.${ignorados ? ` ${ignorados} itens com problema ficaram de fora.` : ""}`;
    });

  return (
    <Pagina titulo="Sobre">
      <div className="cartao max-w-2xl divide-y divide-borda !py-1">
        <div className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="rotulo !mb-0">Seus dados</p>
            <p className="text-sm">Marca, carrosséis e imagens ficam só neste computador. Faça um backup de vez em quando e antes de trocar de computador.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-primaria" disabled={ocupado} onClick={exportar}>Fazer backup</button>
            <button type="button" className="btn btn-secundaria" disabled={ocupado} onClick={importar}>Restaurar</button>
          </div>
        </div>
        {aviso && <p role={aviso.tipo === "erro" ? "alert" : "status"} className={`py-3 text-sm ${aviso.tipo === "erro" ? "text-erro" : ""}`}>{aviso.texto}</p>}
        <div className="py-4">
          <p className="rotulo !mb-0">Versão</p>
          <p className="text-sm">CazaTech Studio {VERSAO}</p>
        </div>
        <div className="space-y-2 py-4 text-sm">
          <p className="rotulo !mb-0">Licenças e créditos</p>
          <p>Feito a partir do Open SaaS (MIT, © 2023 wasp-lang) e do SwipeKit (MIT, © 2026 Wasim Jalali).</p>
          <p>Elementos 3D do 3dicons, de realvjy (CC0). Fotos de exemplo do Wikimedia Commons (CC0).</p>
          <p>Remoção de fundo com MODNet (Apache-2.0) e ONNX Runtime Web (MIT).</p>
          <p>Fontes pelo Fontsource, sob a SIL Open Font License; Permanent Marker sob a Apache License 2.0.</p>
          <p>O nome e o logotipo CazaTech são da CazaTech.</p>
        </div>
      </div>
    </Pagina>
  );
}

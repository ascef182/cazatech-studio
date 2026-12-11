// Os 14 estilos com título de 8 palavras e apoio de 15, em 4:5 e 1:1, sem e com composição.
// Uso (Playwright "run code" com o app em http://localhost:3000). Devolve a contagem de avisos e
// deixa em window.__folha uma imagem com todos os slides compostos em 4:5.
async (page) => {
  await page.goto("http://localhost:3000/");
  await page.waitForTimeout(2500);
  return await page.evaluate(async () => {
    const [E, D, El, F, C] = await Promise.all(["estilos", "desenho", "elementos", "fotos", "compor"].map((m) => import(`/src/studio/${m}.ts`)));
    await D.carregarFontes();
    const marca = { name: "Clínica Aurora", handle: "@clinicaaurora", color: "#0F766E", theme: "claro", font: "moderna", logoId: null };
    const roteiro = { chamada: "Antes de agendar", titulo: "Cinco cuidados que quase ninguém conta sobre *peeling*", sub: "Entenda como preparar a pele, o que evitar nos dias seguintes e quando procurar avaliação." };
    const total = {};
    const sobras = [];
    for (const formato of ["retrato", "quadrado"]) {
      const folha = document.createElement("canvas");
      const A = formato === "retrato" ? 270 : 216;
      folha.width = 216 * 7;
      folha.height = A * E.ESTILOS.length;
      for (const [linha, estilo] of E.ESTILOS.entries()) {
        const base = estilo.montar().map((_, i, t) => ({ ...roteiro, cta: i === t.length - 1 ? "Agendar avaliação" : "", fundo: "liso", layout: "base" }));
        const antes = E.adaptarAoFormato(E.aplicarEstilo(base, estilo), "retrato", formato);
        await El.carregarElementos(antes);
        await F.carregarFotos(antes);
        const depois = await C.comporSlides(antes, formato, marca);
        for (const [nome, slides] of [["antes", antes], ["depois", depois]]) {
          for (const [i, s] of slides.entries()) {
            const problemas = C.problemasDoSlide(s, formato, marca, i, slides.length);
            const chave = `${formato} ${nome}`;
            total[chave] ??= { slides: 0, comAviso: 0 };
            total[chave].slides++;
            if (problemas.length) total[chave].comAviso++;
            if (problemas.length && nome === "depois") sobras.push(`${formato} ${estilo.nome} ${i + 1}: ${problemas.map((p) => `${p.tipo}/${p.onde}`).join(",")}`);
          }
        }
        for (const [i, s] of depois.slice(0, 7).entries()) {
          const c = document.createElement("canvas");
          D.desenhar(c, s, { marca, formato, indice: i, total: depois.length });
          folha.getContext("2d").drawImage(c, i * 216, linha * A, 216, A);
        }
      }
      if (formato === "retrato") window.__folha = folha.toDataURL("image/jpeg", 0.85);
    }
    return { total, sobras };
  });
}

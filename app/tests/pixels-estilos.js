// Prova que um carrossel já salvo continua igual: desenha cada slide com o `desenho.ts` do último commit e com o atual.
// Antes: git show HEAD:app/src/studio/desenho.ts > src/studio/zz_desenho_original.ts   (apague depois)
// Uso: Playwright "run code" com o app em http://localhost:3000. Esperado: { slides: 180, diferentes: [] }.
async (page) => {
  await page.goto("http://localhost:3000/");
  await page.waitForTimeout(4000);
  return await page.evaluate(async () => {
    const [E, D, O, El, F] = await Promise.all(["estilos", "desenho", "zz_desenho_original", "elementos", "fotos"].map((m) => import(`/src/studio/${m}.ts`)));
    await D.carregarFontes();
    await O.carregarFontes();
    const marca = { name: "Clínica Aurora", handle: "@aurora", color: "#0F766E", theme: "claro", font: "moderna", logoId: null };
    const diferentes = [];
    let slidesVistos = 0;
    for (const formato of ["retrato", "quadrado"]) {
      for (const estilo of E.ESTILOS) {
        const slides = E.adaptarAoFormato(estilo.montar(), "retrato", formato);
        await El.carregarElementos(slides);
        await F.carregarFotos(slides);
        for (const [indice, slide] of slides.entries()) {
          const pintar = (modulo) => {
            const c = document.createElement("canvas");
            modulo.desenhar(c, slide, { marca, formato, indice, total: slides.length }, 270);
            return c.toDataURL();
          };
          slidesVistos++;
          if (pintar(O) !== pintar(D)) diferentes.push(`${formato}/${estilo.nome}/${indice + 1}`);
        }
      }
    }
    return { slides: slidesVistos, diferentes };
  });
}

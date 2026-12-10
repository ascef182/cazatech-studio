# Créditos

## Elementos 3D (`app/public/elementos/`)
[3dicons](https://3dicons.co), de [realvjy](https://github.com/realvjy/3dicons), sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): uso livre, inclusive comercial, sem exigência de crédito. Registramos mesmo assim, com agradecimento.

Os arquivos são as versões de 400 px do ângulo `dynamic`, convertidas para WebP sem outras alterações.

## Código
- [Open SaaS](https://github.com/wasp-lang/open-saas) (MIT), a base do projeto.
- [SwipeKit](LICENSE), de Wasim Jalali (MIT), o gerador de carrosséis que deu origem à ideia.

## Fontes
Figtree, Fraunces, Nunito, Montserrat, Playfair Display, Bebas Neue, Caveat, Archivo Black, Cormorant Garamond, Anton, DM Serif Display e Pinyon Script, sob a SIL Open Font License, e Permanent Marker, sob a Apache License 2.0, distribuídas pelo [Fontsource](https://fontsource.org).

## Fotos de exemplo (`app/public/fotos/`)
Marcadas como [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) no Wikimedia Commons, redimensionadas e convertidas para WebP; as terminadas em `-recorte` tiveram o fundo removido. Servem de exemplo nos modelos: troque pelas suas antes de publicar. CC0 trata de direito autoral, não do direito de imagem de quem aparece.

| Arquivo | Autoria | Origem |
|---|---|---|
| `notebook` | Christina Morillo | [Commons](https://commons.wikimedia.org/wiki/File:Pexels-christina-morillo-1181498.jpg) |
| `fones` | Bruce Mars | [Commons](https://commons.wikimedia.org/wiki/File:Girl_in_headphones_(cropped).jpg) |
| `sorriso` | Andrea Piacquadio | [Commons](https://commons.wikimedia.org/wiki/File:Pexels-andrea-piacquadio-774909.jpg) |
| `cafe` | Muhammad Raufan Yusup muhraufan | [Commons](https://commons.wikimedia.org/wiki/File:Man_sitting_with_laptop_(Unsplash).jpg) |
| `camera` | Joseph Chan yulokchan | [Commons](https://commons.wikimedia.org/wiki/File:Photographer_focusing_camera_(Unsplash).jpg) |
| `creme` | stux | [Commons](https://commons.wikimedia.org/wiki/File:Cream_in_round_container.jpg) |
| `sala-quente` | não informada | [Commons](https://commons.wikimedia.org/wiki/File:Living_Room_Interior_Designer_-_Picker_Online.jpg) |
| `oculos` | Seth Doyle sethdoylee | [Commons](https://commons.wikimedia.org/wiki/File:Man_vanguard_glasses_outdoors_(Unsplash).jpg) |
| `saude` | voltamax | [Commons](https://commons.wikimedia.org/wiki/File:Female_Nurse.jpg) |
| `casa` | GregoryButler | [Commons](https://commons.wikimedia.org/wiki/File:White_Wooden_Building_(Pexels_53610).jpg) |
| `sala` | Jarosław Ceborski jarson | [Commons](https://commons.wikimedia.org/wiki/File:Living_room_(Unsplash).jpg) |
| `fachada` | Cagatay Orhan cagatayorhan | [Commons](https://commons.wikimedia.org/wiki/File:Orange_house_windows_(Unsplash).jpg) |

## Remoção de fundo
- [MODNet](https://huggingface.co/Xenova/modnet) (Apache-2.0, [texto da licença](app/public/modelos/LICENCA-modnet.txt)), revisão `fa2fa54605`, arquivo `onnx/model_fp16.onnx`, em `app/public/modelos/modnet.onnx`.
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT), que roda o modelo no navegador.

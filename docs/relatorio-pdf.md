# Relatório em PDF direto do site — desenho (30/11/2026)

## Para quê
Quem avalia um ponto ou uma cidade precisa levar a conclusão para uma reunião ou mandar para o sócio sem copiar números de tela em tela. O botão gera uma página A4 limpa e o navegador salva em PDF ("Salvar como PDF" na janela de impressão). Nada vai para servidor: o relatório é montado no próprio navegador com os mesmos números que a tela mostra.

## Três relatórios
1. **Ponto** (botão na aba Detalhe, vale para candidata ou loja): capa com a resposta rápida, mapa com os círculos de 3 e 5 km, números do raio, componentes da nota, sobreposição com as lojas, concorrentes, a cidade como um todo e as fontes.
2. **Cidade** (botão em cada cartão da aba Cidades): números da cidade, posição entre as 1.793, indicadores (crescimento, PIB, emprego, turismo, ensino superior), principais bairros com a loja Mana Poke mais próxima, mapa e **ranking das candidatas que estão dentro da cidade**, com a nota explicada.
3. **Comparativo** (botão na aba Cenário): 2 ou 3 candidatas lado a lado (nota, área nova, moradores, renda, empregos, concorrentes, lojas por perto), mapa com todos os círculos, o que cada abertura acrescenta e quanto uma tira da outra (canibalização).

## Decisões
- **Sem biblioteca e sem servidor.** HTML próprio + CSS de impressão (`@page A4`). O arquivo PDF é o do navegador.
- **Mapa desenhado pelo site**: quadros do OpenStreetMap como `<img>` e, por cima, um SVG com os círculos e pinos calculados aqui. Se o fundo não carregar, o SVG continua mostrando círculos, lojas e candidatas sobre fundo claro. Antes de abrir a janela de impressão o site espera os quadros carregarem (máximo 6 s).
- **Só dado público**: nada de fluxo/horários do Google, avaliações nem faturamento. Cada bloco traz fonte e data; dado ausente aparece como "sem dado".
- **A nota não muda**: os indicadores novos (crescimento, PIB, emprego, turismo, ensino superior) continuam só informativos no relatório.
- **Marca própria**: "Mana Poke · Expansão", mesmo estilo do site.
- O botão antigo "Relatório para imprimir" (Ajustes) passa a abrir o relatório do ranking de todas as candidatas, no mesmo formato A4.

## Limites
- O navegador decide o nome do arquivo e o cabeçalho/rodapé de impressão: o relatório orienta a desmarcar "Cabeçalhos e rodapés" e marcar "Gráficos de fundo".
- O fundo do mapa depende da internet no momento de gerar.

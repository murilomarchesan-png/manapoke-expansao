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

## Versão visual (30/11/2026, tarde)
O primeiro formato tinha muito texto. Os quatro relatórios agora são mais gráficos e curtos (cidade 3 páginas, ponto 7, comparativo 5 com 2 raios, ranking 6):
- **Anéis de nota** (0 a 100, cor por faixa: verde 60+, amarelo 40 a 59, vermelho abaixo) no topo de cada relatório, com o veredito em uma palavra.
- **Cartões de números e barras** no lugar de tabelas longas; o melhor valor de cada medida vem em negrito com fundo verde. A tabela de fatores da nota vira mapa de calor (verde, amarelo, vermelho).
- **Mapa de calor da presença de pessoas** por quadra de 500 m (moradores + 0,5 × empregos formais, em cinco faixas) sob os círculos de 3 e 5 km. É um **indicador estimado a partir do Censo e da RAIS**, não uma contagem de passantes.
- **Melhores localidades** (relatório da cidade): ranking dos bairros pela mesma nota do ponto, avaliada no centro de cada bairro, com mapa numerado.
- **Pontos fortes, pontos de atenção e recomendação** em frases curtas, geradas por regra a partir dos fatores da nota (≥ 70 forte, ≤ 40 fraco), do percentual de área nova, de concorrentes de poke e dos avisos de precisão e cobertura.
- Zoom fracionário (passos de 0,25) no mapa, para o círculo ocupar o quadro; os quadros do OSM são ampliados no navegador.

### O que não existe em dado público
Fluxo de carros, trânsito e movimento por horário **não têm fonte pública nacional** (rodovias têm contagem oficial só em trechos, ruas não). O relatório não inventa: mostra a presença de pessoas estimada acima e diz o que ela é. Fluxo real por horário só viria de fonte paga de terceiros (Google Maps/Apify), com custo e termos próprios, e ficaria fora do repositório público; isso é decisão do Murilo.

## Correção dos concorrentes (30/11/2026, noite)
A base de concorrentes só trazia os CNPJs a até 6 km de uma loja Mana Poke. Cidade sem loja (ex.: Balneário Camboriú, Itajaí, Blumenau, Chapecó) saía com zero concorrente, o que parecia "mercado vazio" e não era: era área sem consulta. Agora a base cobre todos os municípios de SP, SC e MG (7.510 pontos, base da Receita de 11/10/2026). Balneário Camboriú a 4 km: 4 de poke, 13 saudável/fit, 23 açaí, 45 japonês.

# Validação da grade de demanda

Grade de 500 m (setor → célula do ponto interno; célula parcial por amostragem) comparada, em 20 pontos (lojas) e 2 raios, com o cálculo exato por interseção de setores censitários (moradores e renda) e por CEP (empregos RAIS), feito em uma base PostGIS interna em modo somente leitura.

| Indicador | Erro absoluto mediano | Erro absoluto máximo |
|---|---|---|
| Moradores | 0.5% | 3.9% |
| Empregos (RAIS) | 0.5% | 14.7% |
| Renda média do responsável | 0.3% | 1.3% |

| Loja | Raio km | Moradores (cálculo exato) | Moradores (grade) | Δ | Empregos (cálculo exato) | Empregos (grade) | Δ | Renda (cálculo exato) | Renda (grade) | Δ |
|---|---|---|---|---|---|---|---|---|---|---|
| Sorocaba | 3 | 124.058 | 122.211 | -1.5% | 96.416 | 97.701 | +1.3% | 5857 | 5866 | +0.2% |
| Sorocaba | 5 | 363.172 | 363.912 | +0.2% | 156.766 | 157.169 | +0.3% | 4507 | 4475 | -0.7% |
| Itu | 3 | 89.099 | 88.621 | -0.5% | 37.092 | 37.418 | +0.9% | 3796 | 3831 | +0.9% |
| Itu | 5 | 112.966 | 113.311 | +0.3% | 44.624 | 44.590 | -0.1% | 3961 | 3957 | -0.1% |
| São José dos Campos | 3 | 115.422 | 116.630 | +1.0% | 97.199 | 99.347 | +2.2% | 8682 | 8652 | -0.4% |
| São José dos Campos | 5 | 274.427 | 274.791 | +0.1% | 144.794 | 145.287 | +0.3% | 6364 | 6375 | +0.2% |
| Indaiatuba | 3 | 89.430 | 88.776 | -0.7% | 42.317 | 42.119 | -0.5% | 5931 | 5916 | -0.3% |
| Indaiatuba | 5 | 164.643 | 164.547 | -0.1% | 55.266 | 55.928 | +1.2% | 5755 | 5766 | +0.2% |
| Taubaté | 3 | 114.038 | 112.738 | -1.1% | 54.247 | 53.571 | -1.2% | 4506 | 4497 | -0.2% |
| Taubaté | 5 | 242.442 | 242.637 | +0.1% | 71.849 | 71.807 | -0.1% | 3895 | 3890 | -0.1% |
| Hortolândia | 3 | 89.686 | 90.175 | +0.5% | 16.975 | 16.748 | -1.3% | 3573 | 3579 | +0.2% |
| Hortolândia | 5 | 220.008 | 222.962 | +1.3% | 37.808 | 37.373 | -1.2% | 3261 | 3258 | -0.1% |
| Paulínia | 3 | 36.078 | 34.676 | -3.9% | 33.538 | 33.595 | +0.2% | 6084 | 6025 | -1.0% |
| Paulínia | 5 | 96.590 | 94.913 | -1.7% | 44.473 | 50.995 | +14.7% | 4933 | 4992 | +1.2% |
| Piracicaba | 3 | 82.317 | 82.004 | -0.4% | 68.553 | 68.902 | +0.5% | 5697 | 5671 | -0.5% |
| Piracicaba | 5 | 227.420 | 224.399 | -1.3% | 99.345 | 99.587 | +0.2% | 4713 | 4721 | +0.2% |
| Americana | 3 | 110.307 | 109.639 | -0.6% | 55.551 | 56.966 | +2.5% | 4649 | 4628 | -0.5% |
| Americana | 5 | 248.389 | 248.662 | +0.1% | 97.459 | 96.982 | -0.5% | 3983 | 3969 | -0.4% |
| Limeira | 3 | 101.154 | 103.725 | +2.5% | 46.817 | 45.525 | -2.8% | 4224 | 4194 | -0.7% |
| Limeira | 5 | 255.289 | 253.281 | -0.8% | 79.433 | 78.940 | -0.6% | 3484 | 3494 | +0.3% |
| Rio Claro | 3 | 70.764 | 72.246 | +2.1% | 42.002 | 41.811 | -0.5% | 4527 | 4516 | -0.2% |
| Rio Claro | 5 | 176.408 | 175.809 | -0.3% | 54.825 | 54.425 | -0.7% | 3717 | 3719 | +0.1% |
| Bauru | 3 | 99.006 | 99.773 | +0.8% | 96.134 | 91.304 | -5.0% | 5180 | 5165 | -0.3% |
| Bauru | 5 | 258.323 | 257.505 | -0.3% | 117.880 | 117.877 | -0.0% | 4389 | 4397 | +0.2% |
| Marília | 3 | 72.672 | 70.999 | -2.3% | 45.658 | 45.700 | +0.1% | 4310 | 4350 | +0.9% |
| Marília | 5 | 154.810 | 154.981 | +0.1% | 57.514 | 57.532 | +0.0% | 3920 | 3916 | -0.1% |
| São Carlos | 3 | 103.680 | 102.376 | -1.3% | 55.159 | 55.727 | +1.0% | 4415 | 4375 | -0.9% |
| São Carlos | 5 | 194.344 | 194.837 | +0.3% | 73.093 | 72.973 | -0.2% | 3996 | 4006 | +0.3% |
| Araraquara | 3 | 80.590 | 81.471 | +1.1% | 55.729 | 55.518 | -0.4% | 4455 | 4440 | -0.3% |
| Araraquara | 5 | 164.882 | 166.271 | +0.8% | 73.998 | 74.334 | +0.5% | 4168 | 4165 | -0.1% |
| Araçatuba Centro | 3 | 88.445 | 88.810 | +0.4% | 41.737 | 41.940 | +0.5% | 4303 | 4283 | -0.5% |
| Araçatuba Centro | 5 | 170.397 | 169.741 | -0.4% | 51.702 | 51.945 | +0.5% | 3710 | 3727 | +0.5% |
| Ribeirão Preto Jardim Sumaré | 3 | 152.570 | 152.434 | -0.1% | 122.462 | 120.865 | -1.3% | 5118 | 5108 | -0.2% |
| Ribeirão Preto Jardim Sumaré | 5 | 361.606 | 362.410 | +0.2% | 184.731 | 184.442 | -0.2% | 5056 | 5054 | -0.0% |
| Ribeirão Preto Jardim Botânico | 3 | 96.523 | 99.363 | +2.9% | 68.364 | 70.022 | +2.4% | 8640 | 8528 | -1.3% |
| Ribeirão Preto Jardim Botânico | 5 | 251.691 | 252.885 | +0.5% | 158.839 | 159.598 | +0.5% | 6491 | 6494 | +0.0% |
| Catanduva | 3 | 76.149 | 76.539 | +0.5% | 37.815 | 37.737 | -0.2% | 3573 | 3577 | +0.1% |
| Catanduva | 5 | 111.513 | 111.833 | +0.3% | 41.961 | 41.964 | +0.0% | 3303 | 3297 | -0.2% |
| São José do Rio Preto | 3 | 111.864 | 112.973 | +1.0% | 97.658 | 98.456 | +0.8% | 5144 | 5133 | -0.2% |
| São José do Rio Preto | 5 | 239.483 | 240.635 | +0.5% | 141.048 | 142.971 | +1.4% | 4846 | 4863 | +0.4% |

## Santa Catarina (conferência de 20/11/2026)

12 pontos em 12 cidades de SC (Florianópolis, Joinville, Blumenau, Chapecó, Criciúma, Itajaí, Balneário Camboriú, Lages, Jaraguá do Sul, São José, Palhoça, Tubarão), 2 raios, mesma comparação com o cálculo exato por interseção de setores e por CEP:

```
pop erro mediano 0.85 % | máx 1.65 %
emp erro mediano 0.78 % | máx 3.61 %
renda erro mediano 0.18 % | máx 1.23 %
```

A população somada da grade de SC bate com o Censo 2022 (7.610.361).

## Minas Gerais (conferência de 29/11/2026)

12 pontos em 12 cidades de MG (Belo Horizonte, Uberlândia, Juiz de Fora, Montes Claros, Uberaba, Contagem, Poços de Caldas, Varginha, Governador Valadares, Ipatinga, Diamantina, Pouso Alegre), 2 raios, mesma comparação com o cálculo exato por interseção de setores e por CEP:

```
pop erro mediano 0.63 % | máx 2.45 %
emp erro mediano 0.46 % | máx 5.98 %
renda erro mediano 0.15 % | máx 1.11 %
```

A população somada da grade de MG bate com o Censo 2022 (20.539.989); a grade inteira (SP + SC + MG) soma 72.561.588. Limite conhecido: em algumas cidades o RAIS não tem endereço por CEP que dê para localizar (154 dos 853 municípios de MG têm zero vínculos geolocalizados; Diamantina aparece com 0 empregos no raio, igual no cálculo exato). Nesses lugares o componente "comércio e emprego" da nota subestima o real. Poços de Caldas 3 km tem a maior diferença de empregos (+6%).

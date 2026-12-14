# CestaExata

Descubra quais embalagens de um mesmo produto levar para atingir a quantidade desejada pelo menor total no caixa.

Para comprar **1,5 kg** de arroz, compare 500 g a R$ 8,90 com 1 kg a R$ 16,50. Embora o pacote de 1 kg tenha o menor preço por quilo, levar dois custaria R$ 33,00. Um de cada custa **R$ 25,40** e atende à lista sem sobra.

## Abrir sem instalar

Abra [CestaExata.html](docs/CestaExata.html) no GitHub e clique em **Download raw file** para salvar o arquivo. Abra a cópia no navegador, mesmo sem conexão. No celular, use o navegador em vez do visualizador de arquivos.

![Combinação de 500 g e 1 kg, total de R$ 25,40 e nenhuma sobra](docs/exemplo.png)

## Gerar a partir do código

Com Node.js 22.14 ou superior e npm, execute os comandos abaixo na raiz do projeto.

```sh
npm ci
npm test
npm run build
```

Abra `dist/index.html` diretamente no navegador. Esse arquivo contém todo o aplicativo e funciona sem internet. Escolha peso, volume ou unidades e edite os dados do exemplo. O cupom é atualizado automaticamente. Os dados ficam na memória da página, sem envio nem armazenamento permanente.

## Integrar a uma lista de compras

O núcleo é um módulo JavaScript ESM sem DOM ou dependências. Na raiz do CestaExata, rode `npm pack`. No projeto consumidor, instale o arquivo gerado com `npm install ./cesta-exata-0.1.0.tgz`, ajustando o caminho conforme necessário. O consumidor pode importá-lo sem compilar o aplicativo.

```js
import { quantity, price, solve } from 'cesta-exata';

const rice = {
  target: quantity('1,5', 'kg'),
  options: [
    { size: quantity('500', 'g'), cost: price('8,90') },
    { size: quantity('1', 'kg'), cost: price('16.50') },
  ],
};
const plan = solve(rice.target, rice.options);
console.log(plan);
// { cost: 2540, size: 1500, count: 2, recipe: [1, 1] }
```

- `quantity(text, unit)` converte `g` ou `kg` em gramas, `ml` ou `L` em mililitros e `un` em unidades. Use inteiros nas medidas básicas e até três casas decimais em kg e L. O alvo e cada pacote admitem de 1 a 100.000 medidas básicas.
- `price(text)` converte reais em centavos inteiros, de R$ 0,01 a R$ 99.999,99. Aceita até duas casas decimais.
- Os conversores recebem strings com vírgula ou ponto decimal, sem separador de milhar. Devolvem `null` se a entrada for inválida. Valide esses retornos antes de calcular.
- `solve(target, packs)` recebe o alvo inteiro e de duas a cinco opções com `size` e `cost` inteiros nos limites acima. Use sempre a mesma medida básica em uma chamada. Valores inválidos geram `RangeError`.
- O resultado traz o total em centavos (`cost`), a quantidade comprada (`size`), o número de pacotes (`count`) e quantos levar de cada opção na ordem original (`recipe`). A sobra é `size - target`.

## Critérios e limites

O cálculo considera estoque ilimitado, preços fixos por pacote e embalagens inteiras. Desempata pelo menor excedente e depois pelo menor número de pacotes. Não considera descontos progressivos, frete ou diferenças de qualidade.

A programação dinâmica resolve cada quantidade restante por ordem crescente. Para um alvo de T medidas básicas e N embalagens, o tempo é O(T × N) e a memória é O(T). Os testes incluem os limites numéricos, empates e a comparação com enumeração exaustiva em 144 cenários pequenos.

Para atualizar a cópia de distribuição após editar o código, execute `npm run build -- --portable`.

## Licença

[MIT](LICENSE).
